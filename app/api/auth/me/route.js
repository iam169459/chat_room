import { NextResponse } from 'next/server';
import { getAuthUser, sanitizeUser } from '@/lib/auth';

export async function GET(req) {
  const user = await getAuthUser(req);
  if (!user) return NextResponse.json({ user: null }, { status: 401 });
  return NextResponse.json({ user: sanitizeUser(user) });
}
