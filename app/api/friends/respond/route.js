import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { emitToUser } from '@/lib/emit';
import { withDb } from '@/lib/db-errors';

export const dynamic = 'force-dynamic';

export const POST = withDb(async (req) => {
  const me = await getAuthUser(req);
  if (!me) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { requestId, action } = await req.json();
  const request = await prisma.friendRequest.findUnique({ where: { id: requestId } });
  if (!request || request.receiverId !== me.id || request.status !== 'pending') {
    return NextResponse.json({ error: 'Request not found' }, { status: 404 });
  }
  if (action === 'accept') {
    await prisma.$transaction([
      prisma.friendRequest.update({ where: { id: requestId }, data: { status: 'accepted' } }),
      prisma.friendship.create({ data: { userAId: request.senderId, userBId: request.receiverId } }),
    ]);
    emitToUser(request.senderId, 'friend:accepted', { user: { id: me.id, username: me.username, displayName: me.displayName, avatarUrl: me.avatarUrl } });
    return NextResponse.json({ status: 'friends' });
  }
  await prisma.friendRequest.update({ where: { id: requestId }, data: { status: 'declined' } });
  return NextResponse.json({ status: 'declined' });
});
