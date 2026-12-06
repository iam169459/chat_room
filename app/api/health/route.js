import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { friendlyDbError } from '@/lib/db-errors';
import { withDb } from '@/lib/db-errors';

export const dynamic = 'force-dynamic';

export const GET = withDb(async () => {
  const vercel = Boolean(process.env.VERCEL);
  if (!process.env.DATABASE_URL) {
    return NextResponse.json({
      ok: false,
      vercel,
      database: 'not configured',
      hint: friendlyDbError(null),
    }, { status: 200 });
  }
  try {
    await prisma.$connect();
    return NextResponse.json({ ok: true, vercel, database: 'connected' });
  } catch (err) {
    return NextResponse.json({ ok: false, vercel, database: 'error', hint: friendlyDbError(err) });
  }
});
