import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { withDb } from '@/lib/db-errors';

export const dynamic = 'force-dynamic';

export const POST = withDb(async (req, { params }) => {
  const me = await getAuthUser(req);
  if (!me) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const room = await prisma.room.findUnique({ where: { id: params.id } });
  if (!room) return NextResponse.json({ error: 'Room not found' }, { status: 404 });
  if (room.isPrivate) return NextResponse.json({ error: 'This room is private — use an invite code' }, { status: 403 });
  await prisma.roomMember.upsert({
    where: { roomId_userId: { roomId: room.id, userId: me.id } },
    update: {},
    create: { roomId: room.id, userId: me.id },
  });
  return NextResponse.json({ ok: true });
});
