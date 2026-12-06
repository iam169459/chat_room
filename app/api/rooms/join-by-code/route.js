import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { withDb } from '@/lib/db-errors';

export const dynamic = 'force-dynamic';

export const POST = withDb(async (req) => {
  const me = await getAuthUser(req);
  if (!me) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { code } = await req.json();
  const room = await prisma.room.findUnique({ where: { inviteCode: (code || '').trim() } });
  if (!room) return NextResponse.json({ error: 'Invalid invite code' }, { status: 404 });
  await prisma.roomMember.upsert({
    where: { roomId_userId: { roomId: room.id, userId: me.id } },
    update: {},
    create: { roomId: room.id, userId: me.id },
  });
  return NextResponse.json({ room: { id: room.id, name: room.name } });
});
