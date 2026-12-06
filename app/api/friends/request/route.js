import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { emitToUser } from '@/lib/emit';
import { withDb } from '@/lib/db-errors';

export const dynamic = 'force-dynamic';

export const POST = withDb(async (req) => {
  const me = await getAuthUser(req);
  if (!me) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { userId } = await req.json();
  if (!userId || userId === me.id) return NextResponse.json({ error: 'Invalid user' }, { status: 400 });

  const target = await prisma.user.findUnique({ where: { id: userId } });
  if (!target) return NextResponse.json({ error: 'User not found' }, { status: 404 });

  const friendship = await prisma.friendship.findFirst({
    where: { OR: [{ userAId: me.id, userBId: userId }, { userAId: userId, userBId: me.id }] },
  });
  if (friendship) return NextResponse.json({ error: 'Already friends' }, { status: 409 });

  const existing = await prisma.friendRequest.findFirst({
    where: { status: 'pending', senderId: userId, receiverId: me.id },
  });
  if (existing) {
    await prisma.$transaction([
      prisma.friendRequest.update({ where: { id: existing.id }, data: { status: 'accepted' } }),
      prisma.friendship.create({ data: { userAId: me.id, userBId: userId } }),
    ]);
    emitToUser(userId, 'friend:accepted', { user: { id: me.id, username: me.username, displayName: me.displayName, avatarUrl: me.avatarUrl } });
    return NextResponse.json({ status: 'friends' });
  }

  const request = await prisma.friendRequest.upsert({
    where: { senderId_receiverId: { senderId: me.id, receiverId: userId } },
    update: { status: 'pending' },
    create: { senderId: me.id, receiverId: userId, status: 'pending' },
  });
  const notification = await prisma.notification.create({
    data: { userId, type: 'friend_request', actorId: me.id, payload: JSON.stringify({ requestId: request.id }) },
    include: { actor: true },
  });
  emitToUser(userId, 'notification:new', { type: 'friend_request', actor: { id: me.id, username: me.username, displayName: me.displayName, avatarUrl: me.avatarUrl }, id: notification.id });
  return NextResponse.json({ status: 'request_sent' });
});
