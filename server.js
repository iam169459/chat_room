const http = require('http');
const next = require('next');
const { Server } = require('socket.io');
const { parse } = require('url');
const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');
const jwt = require('jsonwebtoken');

if (!process.env.DATABASE_URL) process.env.DATABASE_URL = 'file:./dev.db';

const dev = process.env.NODE_ENV !== 'production';
const port = process.env.PORT || 3000;
const SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';

const app = next({ dev });
const handle = app.getRequestHandler();

function ensureDatabase() {
  if (process.env.SKIP_DB_PUSH === '1') return;
  try {
    execSync(`node "${path.join(__dirname, 'scripts', 'setup-db.js')}"`, { stdio: 'inherit' });
  } catch (err) {
    console.error('Warning: could not set up the database automatically:', err.message);
  }
}

ensureDatabase();

// Require the Prisma client AFTER database setup so a freshly generated
// client (e.g. after switching DATABASE_URL to another provider) is loaded.
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

app.prepare().then(() => {
  const server = http.createServer((req, res) => {
    handle(req, res, parse(req.url, true));
  });

  const io = new Server(server, { maxHttpBufferSize: 2e6 });
  globalThis.__io = io;
  const onlineUsers = new Map();
  globalThis.__onlineUsers = {
    has: id => onlineUsers.has(id),
    size: onlineUsers.size,
    keys: () => onlineUsers.keys(),
  };

  io.use(async (socket, next) => {
    try {
      let token = socket.handshake.auth && socket.handshake.auth.token;
      if (!token && socket.handshake.headers.cookie) {
        const match = socket.handshake.headers.cookie
          .split(';')
          .map(s => s.trim())
          .find(s => s.startsWith('token='));
        if (match) token = decodeURIComponent(match.slice(6));
      }
      if (!token) return next();
      const payload = jwt.verify(token, SECRET);
      const user = await prisma.user.findUnique({ where: { id: payload.id } });
      if (user) {
        socket.userId = user.id;
        socket.user = { id: user.id, displayName: user.displayName, username: user.username, avatarUrl: user.avatarUrl };
      }
      next();
    } catch (e) {
      next();
    }
  });

  io.on('connection', async socket => {
    console.log('[debug] connection, userId:', socket.userId || 'NONE');
    if (!socket.userId) return;
    const userId = socket.userId;
    socket.join(`user:${userId}`);

    // Register all event handlers synchronously before any async work so a
    // slow or failed DB query can never leave the socket without handlers.
    socket.on('room:join', async (roomId, cb) => {
      console.log('[debug] room:join handler entered', roomId, userId);
      try {
        console.log('[debug] querying member');
        const member = await prisma.roomMember.findUnique({
          where: { roomId_userId: { roomId, userId } },
        });
        console.log('[debug] member result:', member ? member.id : null);
        if (!member) return cb && cb({ error: 'Not a member' });
        socket.join(`room:${roomId}`);
        cb && cb({ ok: true });
      } catch {
        cb && cb({ error: 'Join failed' });
      }
    });

    socket.on('chat:message', async (data, cb) => {
      try {
        const content = (data.content || '').trim().slice(0, 4000);
        if (!content) return;
        let message;
        let target;
        if (data.roomId) {
          const member = await prisma.roomMember.findUnique({
            where: { roomId_userId: { roomId: data.roomId, userId } },
          });
          if (!member) return cb && cb({ error: 'Not a member' });
          message = await prisma.message.create({
            data: { roomId: data.roomId, senderId: userId, content },
            include: { sender: true },
          });
          target = `room:${data.roomId}`;
        } else if (data.directChatId) {
          const chat = await prisma.directChat.findUnique({ where: { id: data.directChatId } });
          if (!chat || (chat.userAId !== userId && chat.userBId !== userId))
            return cb && cb({ error: 'Not allowed' });
          message = await prisma.message.create({
            data: { directChatId: data.directChatId, senderId: userId, content },
            include: { sender: true },
          });
          const otherId = chat.userAId === userId ? chat.userBId : chat.userAId;
          io.to(`user:${otherId}`).emit('notification:new', {
            type: 'message',
            payload: { directChatId: chat.id, from: socket.user },
          });
          target = [`user:${userId}`, `user:${otherId}`];
        } else return;
        const payload = serializeMessage(message);
        if (Array.isArray(target)) target.forEach(t => io.to(t).emit('chat:message', payload));
        else io.to(target).emit('chat:message', payload);
        cb && cb({ ok: true, message: payload });
      } catch (e) {
        cb && cb({ error: 'Send failed' });
      }
    });

    socket.on('chat:typing', data => {
      if (data.roomId) {
        socket.to(`room:${data.roomId}`).emit('chat:typing', { roomId: data.roomId, user: socket.user });
      } else if (data.directChatId) {
        prisma.directChat
          .findUnique({ where: { id: data.directChatId } })
          .then(chat => {
            if (!chat) return;
            const otherId = chat.userAId === userId ? chat.userBId : chat.userAId;
            io.to(`user:${otherId}`).emit('chat:typing', { directChatId: data.directChatId, user: socket.user });
          });
      }
    });

    socket.on('disconnect', () => {
      const count = (onlineUsers.get(userId) || 1) - 1;
      if (count <= 0) {
        onlineUsers.delete(userId);
        io.emit('presence:update', { userId, online: false });
      } else {
        onlineUsers.set(userId, count);
      }
    });

    // Async presence broadcast — safe to run after handler registration.
    (async () => {
      try {
        const wasOnline = onlineUsers.has(userId);
        onlineUsers.set(userId, (onlineUsers.get(userId) || 0) + 1);
        if (!wasOnline) {
          const friendIds = await getFriendIds(userId);
          friendIds.forEach(f => io.to(`user:${f}`).emit('presence:update', { userId, online: true }));
          io.emit('presence:update', { userId, online: true });
        }
      } catch (err) {
        console.error('Presence error:', err?.message || err);
      }
    })();
  });

  async function getFriendIds(userId) {
    const friendships = await prisma.friendship.findMany({
      where: { OR: [{ userAId: userId }, { userBId: userId }] },
    });
    return friendships.map(f => (f.userAId === userId ? f.userBId : f.userAId));
  }

  function serializeMessage(m) {
    return {
      id: m.id,
      content: m.content,
      createdAt: m.createdAt,
      roomId: m.roomId,
      directChatId: m.directChatId,
      sender: {
        id: m.sender.id,
        username: m.sender.username,
        displayName: m.sender.displayName,
        avatarUrl: m.sender.avatarUrl,
      },
    };
  }

  server.listen(port, err => {
    if (err) throw err;
    console.log(`> Purple Chat ready on http://localhost:${port}`);
  });
});
