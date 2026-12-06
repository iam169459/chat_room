import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { dbErrorResponse } from '@/lib/db-errors';
import { withDb } from '@/lib/db-errors';

export const dynamic = 'force-dynamic';

const ONLINE_WINDOW_MS = 65 * 1000;

export const POST = withDb(async (req) => {
  try {
    const me = await getAuthUser(req);
    if (!me) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    await prisma.user.update({ where: { id: me.id }, data: { lastSeen: new Date() } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return dbErrorResponse(err);
  }
});

export const GET = withDb(async (req) => {
  try {
    const me = await getAuthUser(req);
    if (!me) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const since = new Date(Date.now() - ONLINE_WINDOW_MS);
    const online = await prisma.user.findMany({
      where: { lastSeen: { gte: since } },
      select: { id: true },
    });
    return NextResponse.json({ onlineIds: online.map(u => u.id) });
  } catch (err) {
    return dbErrorResponse(err);
  }
});
