import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser, publicUser } from '@/lib/auth';
import { withDb } from '@/lib/db-errors';

export const dynamic = 'force-dynamic';

export const GET = withDb(async (req) => {
  const me = await getAuthUser(req);
  if (!me) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const notifications = await prisma.notification.findMany({
    where: { userId: me.id },
    orderBy: { createdAt: 'desc' },
    take: 50,
    include: { actor: true },
  });
  const unread = await prisma.notification.count({ where: { userId: me.id, read: false } });
  return NextResponse.json({
    unread,
    notifications: notifications.map(n => ({
      id: n.id,
      type: n.type,
      payload: JSON.parse(n.payload || '{}'),
      read: n.read,
      createdAt: n.createdAt,
      actor: publicUser(n.actor),
    })),
  });
});
