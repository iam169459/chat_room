import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser, publicUser } from '@/lib/auth';
import { withDb } from '@/lib/db-errors';

export const dynamic = 'force-dynamic';

export const GET = withDb(async (req) => {
  const me = await getAuthUser(req);
  if (!me) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const friendships = await prisma.friendship.findMany({
    where: { OR: [{ userAId: me.id }, { userBId: me.id }] },
  });
  const friendIds = friendships.map(f => (f.userAId === me.id ? f.userBId : f.userAId));
  const friends = await prisma.user.findMany({ where: { id: { in: friendIds } } });

  const incoming = await prisma.friendRequest.findMany({
    where: { receiverId: me.id, status: 'pending' },
    include: { sender: true },
  });
  const outgoing = await prisma.friendRequest.findMany({
    where: { senderId: me.id, status: 'pending' },
    include: { receiver: true },
  });

  return NextResponse.json({
    friends: friends.map(publicUser),
    incoming: incoming.map(r => ({ requestId: r.id, user: publicUser(r.sender) })),
    outgoing: outgoing.map(r => ({ requestId: r.id, user: publicUser(r.receiver) })),
  });
});
