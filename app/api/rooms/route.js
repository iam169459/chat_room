import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { withDb } from '@/lib/db-errors';

export const dynamic = 'force-dynamic';

export const GET = withDb(async (req) => {
  const me = await getAuthUser(req);
  if (!me) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const memberships = await prisma.roomMember.findMany({
    where: { userId: me.id },
    include: { room: { include: { members: { include: { user: true } } } } },
  });
  const publicRooms = await prisma.room.findMany({
    where: { isPrivate: false, id: { notIn: memberships.map(m => m.roomId) } },
    include: { members: true },
    take: 30,
  });
  return NextResponse.json({
    myRooms: memberships.map(m => ({
      id: m.room.id,
      name: m.room.name,
      isPrivate: m.room.isPrivate,
      inviteCode: m.room.inviteCode,
      memberCount: m.room.members.length,
    })),
    discover: publicRooms.map(r => ({
      id: r.id,
      name: r.name,
      isPrivate: r.isPrivate,
      memberCount: r.members.length,
    })),
  });
});

export const POST = withDb(async (req) => {
  const me = await getAuthUser(req);
  if (!me) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { name, isPrivate } = await req.json();
  if (!name?.trim()) return NextResponse.json({ error: 'Room name required' }, { status: 400 });
  const room = await prisma.room.create({
    data: {
      name: name.trim().slice(0, 60),
      isPrivate: Boolean(isPrivate),
      creatorId: me.id,
      members: { create: { userId: me.id } },
    },
  });
  return NextResponse.json({ room: { id: room.id, name: room.name, isPrivate: room.isPrivate, inviteCode: room.inviteCode, memberCount: 1 } });
});
