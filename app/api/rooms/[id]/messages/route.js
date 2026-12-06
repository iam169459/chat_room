import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser, publicUser } from '@/lib/auth';
import { withDb } from '@/lib/db-errors';

export const dynamic = 'force-dynamic';

export const GET = withDb(async (req, { params }) => {
  const me = await getAuthUser(req);
  if (!me) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const member = await prisma.roomMember.findUnique({
    where: { roomId_userId: { roomId: params.id, userId: me.id } },
  });
  if (!member) return NextResponse.json({ error: 'Not a member' }, { status: 403 });
  const messages = await prisma.message.findMany({
    where: { roomId: params.id },
    orderBy: { createdAt: 'desc' },
    take: 100,
    include: { sender: true },
  });
  return NextResponse.json({ messages: messages.reverse().map(m => ({
    id: m.id,
    content: m.content,
    createdAt: m.createdAt,
    roomId: m.roomId,
    sender: publicUser(m.sender),
  })) });
});
