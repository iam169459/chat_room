import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';

export async function POST(req) {
  const me = await getAuthUser(req);
  if (!me) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { userId } = await req.json();
  await prisma.friendship.deleteMany({
    where: {
      OR: [
        { userAId: me.id, userBId: userId },
        { userAId: userId, userBId: me.id },
      ],
    },
  });
  return NextResponse.json({ ok: true });
}
