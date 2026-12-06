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
  const members = await prisma.roomMember.findMany({
    where: { roomId: params.id },
    include: { user: true },
  });
  return NextResponse.json({ members: members.map(m => publicUser(m.user)) });
});
