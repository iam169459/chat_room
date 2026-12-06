import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser, publicUser } from '@/lib/auth';
import { withDb } from '@/lib/db-errors';

export const dynamic = 'force-dynamic';

export const GET = withDb(async (req) => {
  const me = await getAuthUser(req);
  if (!me) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const q = new URL(req.url).searchParams.get('q')?.trim() || '';
  const users = await prisma.user.findMany({
    where: {
      id: { not: me.id },
      ...(q ? { OR: [{ username: { contains: q } }, { displayName: { contains: q } }] } : {}),
    },
    take: 20,
    orderBy: { displayName: 'asc' },
  });
  return NextResponse.json({ users: users.map(publicUser) });
});
