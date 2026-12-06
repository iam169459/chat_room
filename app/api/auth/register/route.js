import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { signToken, sanitizeUser } from '@/lib/auth';

export async function POST(req) {
  const { email, username, displayName, password } = await req.json();
  if (!email || !username || !password || !displayName) {
    return NextResponse.json({ error: 'All fields are required' }, { status: 400 });
  }
  if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
    return NextResponse.json({ error: 'Username must be 3-20 chars (letters, numbers, _)' }, { status: 400 });
  }
  if (password.length < 6) {
    return NextResponse.json({ error: 'Password must be at least 6 characters' }, { status: 400 });
  }
  const exists = await prisma.user.findFirst({
    where: { OR: [{ email: email.toLowerCase() }, { username: username.toLowerCase() }] },
  });
  if (exists) {
    return NextResponse.json({ error: 'Email or username already taken' }, { status: 409 });
  }
  const hashed = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: { email: email.toLowerCase(), username: username.toLowerCase(), displayName, password: hashed },
  });
  const token = signToken(user);
  const res = NextResponse.json({ user: sanitizeUser(user) });
  res.cookies.set('token', token, { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 30 });
  return res;
}
