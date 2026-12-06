import { NextResponse } from 'next/server';
import { withDb } from '@/lib/db-errors';

export const dynamic = 'force-dynamic';

export const POST = withDb(async () => {
  const res = NextResponse.json({ ok: true });
  res.cookies.set('token', '', { httpOnly: true, path: '/', maxAge: 0 });
  return res;
});
