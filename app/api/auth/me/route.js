import { NextResponse } from 'next/server';
import { getAuthUser, sanitizeUser } from '@/lib/auth';
import { withDb } from '@/lib/db-errors';

export const dynamic = 'force-dynamic';

export const GET = withDb(async (req) => {
  const user = await getAuthUser(req);
  if (!user) return NextResponse.json({ user: null }, { status: 401 });
  return NextResponse.json({ user: sanitizeUser(user) });
});
