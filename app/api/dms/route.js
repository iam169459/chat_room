import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser, publicUser } from '@/lib/auth';
import { withDb } from '@/lib/db-errors';

export const dynamic = 'force-dynamic';

export const GET = withDb(async (req) => {
  const me = await getAuthUser(req);
  if (!me) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const chats = await prisma.directChat.findMany({
    where: { OR: [{ userAId: me.id }, { userBId: me.id }] },
    include: {
      messages: { orderBy: { createdAt: 'desc' }, take: 1, include: { sender: true } },
    },
  });
  const list = chats.map(c => {
    const otherId = c.userAId === me.id ? c.userBId : c.userAId;
    return { id: c.id, otherId, lastMessage: c.messages[0] ? { content: c.messages[0].content, createdAt: c.messages[0].createdAt, sender: publicUser(c.messages[0].sender) } : null };
  });
  const otherIds = list.map(c => c.otherId);
  const others = await prisma.user.findMany({ where: { id: { in: otherIds } } });
  const userMap = Object.fromEntries(others.map(publicUser).map(u => [u.id, u]));
  list.forEach(c => { c.other = userMap[c.otherId] || null; });
  list.sort((a, b) => {
    const ta = a.lastMessage ? new Date(a.lastMessage.createdAt).getTime() : 0;
    const tb = b.lastMessage ? new Date(b.lastMessage.createdAt).getTime() : 0;
    return tb - ta;
  });
  return NextResponse.json({ chats: list });
});

export const POST = withDb(async (req) => {
  const me = await getAuthUser(req);
  if (!me) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { userId } = await req.json();
  if (!userId || userId === me.id) return NextResponse.json({ error: 'Invalid user' }, { status: 400 });
  const [a, b] = [me.id, userId].sort();
  const chat = await prisma.directChat.upsert({
    where: { userAId_userBId: { userAId: a, userBId: b } },
    update: {},
    create: { userAId: a, userBId: b },
  });
  return NextResponse.json({ chatId: chat.id });
});
