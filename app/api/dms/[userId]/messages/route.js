import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser, publicUser } from '@/lib/auth';
import { withDb } from '@/lib/db-errors';

export const dynamic = 'force-dynamic';

export const GET = withDb(async (req, { params }) => {
  const me = await getAuthUser(req);
  if (!me) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const [a, b] = [me.id, params.userId].sort();
  const chat = await prisma.directChat.findUnique({
    where: { userAId_userBId: { userAId: a, userBId: b } },
  });
  if (!chat) return NextResponse.json({ messages: [], chatId: null });
  const messages = await prisma.message.findMany({
    where: { directChatId: chat.id },
    orderBy: { createdAt: 'desc' },
    take: 100,
    include: { sender: true },
  });
  return NextResponse.json({
    chatId: chat.id,
    messages: messages.reverse().map(m => ({
      id: m.id,
      content: m.content,
      createdAt: m.createdAt,
      directChatId: m.directChatId,
      sender: publicUser(m.sender),
    })),
  });
});
