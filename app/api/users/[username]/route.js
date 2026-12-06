import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser, publicUser } from '@/lib/auth';
import { withDb } from '@/lib/db-errors';

export const dynamic = 'force-dynamic';

export const GET = withDb(async (req, { params }) => {
  const me = await getAuthUser(req);
  if (!me) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const user = await prisma.user.findUnique({
    where: { username: params.username.toLowerCase() },
    include: {
      posts: {
        orderBy: { createdAt: 'desc' },
        include: {
          author: true,
          comments: { include: { author: true }, orderBy: { createdAt: 'asc' } },
          likes: true,
        },
      },
    },
  });
  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

  let friendship = { status: 'none', requestId: null };
  if (user.id !== me.id) {
    const existing = await prisma.friendship.findFirst({
      where: { OR: [{ userAId: me.id, userBId: user.id }, { userAId: user.id, userBId: me.id }] },
    });
    if (existing) {
      friendship = { status: 'friends' };
    } else {
      const pending = await prisma.friendRequest.findFirst({
        where: {
          status: 'pending',
          OR: [
            { senderId: me.id, receiverId: user.id },
            { senderId: user.id, receiverId: me.id },
          ],
        },
      });
      if (pending) {
        friendship = { status: pending.senderId === me.id ? 'request_sent' : 'request_received', requestId: pending.id };
      }
    }
  }

  return NextResponse.json({
    user: publicUser(user),
    isMe: user.id === me.id,
    friendship,
    posts: user.posts.map(serializePost),
  });
});

function serializePost(p) {
  return {
    id: p.id,
    content: p.content,
    imageUrl: p.imageUrl,
    createdAt: p.createdAt,
    author: publicUser(p.author),
    comments: p.comments.map(c => ({ id: c.id, content: c.content, createdAt: c.createdAt, author: publicUser(c.author) })),
    likes: p.likes.map(l => ({ userId: l.userId, reaction: l.reaction })),
  };
}
