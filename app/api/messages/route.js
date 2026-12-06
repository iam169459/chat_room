import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser, publicUser } from '@/lib/auth';
import { emitToRoom, emitToUser } from '@/lib/emit';
import { dbErrorResponse } from '@/lib/db-errors';
import { withDb } from '@/lib/db-errors';

export const dynamic = 'force-dynamic';

export const POST = withDb(async (req) => {
  try {
    const me = await getAuthUser(req);
    if (!me) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const { roomId, directChatId, content: raw } = await req.json();
    const content = (raw || '').trim().slice(0, 4000);
    if (!content) return NextResponse.json({ error: 'Message cannot be empty' }, { status: 400 });

    let message;
    if (roomId) {
      const member = await prisma.roomMember.findUnique({
        where: { roomId_userId: { roomId, userId: me.id } },
      });
      if (!member) return NextResponse.json({ error: 'You are not a member of this room' }, { status: 403 });
      message = await prisma.message.create({
        data: { roomId, senderId: me.id, content },
        include: { sender: true },
      });
    } else if (directChatId) {
      const chat = await prisma.directChat.findUnique({ where: { id: directChatId } });
      if (!chat || (chat.userAId !== me.id && chat.userBId !== me.id)) {
        return NextResponse.json({ error: 'Not allowed' }, { status: 403 });
      }
      message = await prisma.message.create({
        data: { directChatId, senderId: me.id, content },
        include: { sender: true },
      });
      const otherId = chat.userAId === me.id ? chat.userBId : chat.userAId;
      emitToUser(otherId, 'notification:new', {
        type: 'message',
        payload: { directChatId: chat.id, from: publicUser(me) },
      });
      emitToUser(otherId, 'chat:message', serialize(message));
    } else {
      return NextResponse.json({ error: 'roomId or directChatId required' }, { status: 400 });
    }

    if (roomId) emitToRoom(roomId, 'chat:message', serialize(message));
    return NextResponse.json({ message: serialize(message) });
  } catch (err) {
    return dbErrorResponse(err);
  }
});

function serialize(m) {
  return {
    id: m.id,
    content: m.content,
    createdAt: m.createdAt,
    roomId: m.roomId,
    directChatId: m.directChatId,
    sender: publicUser(m.sender),
  };
}
