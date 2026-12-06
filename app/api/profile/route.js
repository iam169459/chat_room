import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser, sanitizeUser } from '@/lib/auth';
import { withDb } from '@/lib/db-errors';

export const dynamic = 'force-dynamic';

export const PUT = withDb(async (req) => {
  const me = await getAuthUser(req);
  if (!me) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { displayName, bio, avatarUrl, coverUrl } = await req.json();
  const user = await prisma.user.update({
    where: { id: me.id },
    data: {
      ...(displayName ? { displayName: displayName.trim().slice(0, 50) } : {}),
      ...(bio !== undefined ? { bio: String(bio).slice(0, 300) } : {}),
      ...(avatarUrl !== undefined ? { avatarUrl: avatarUrl || '' } : {}),
      ...(coverUrl !== undefined ? { coverUrl: coverUrl || '' } : {}),
    },
  });
  return NextResponse.json({ user: sanitizeUser(user) });
});
