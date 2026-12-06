import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser, publicUser } from '@/lib/auth';
import { emitToUser } from '@/lib/emit';
import { withDb } from '@/lib/db-errors';

export const dynamic = 'force-dynamic';

export const GET = withDb(async (req) => {
  const me = await getAuthUser(req);
  if (!me) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const friendships = await prisma.friendship.findMany({
    where: { OR: [{ userAId: me.id }, { userBId: me.id }] },
  });
  const friendIds = friendships.map(f => (f.userAId === me.id ? f.userBId : f.userAId));
  const posts = await prisma.post.findMany({
    where: { authorId: { in: [me.id, ...friendIds] } },
    orderBy: { createdAt: 'desc' },
    take: 50,
    include: {
      author: true,
      comments: { include: { author: true }, orderBy: { createdAt: 'asc' } },
      likes: true,
    },
  });
  return NextResponse.json({ posts: posts.map(serializePost) });
});

export const POST = withDb(async (req) => {
  const me = await getAuthUser(req);
  if (!me) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { content, imageUrl } = await req.json();
  if (!content?.trim() && !imageUrl) {
    return NextResponse.json({ error: 'Post cannot be empty' }, { status: 400 });
  }
  const post = await prisma.post.create({
    data: { authorId: me.id, content: (content || '').trim().slice(0, 5000), imageUrl: imageUrl || '' },
    include: {
      author: true,
      comments: { include: { author: true }, orderBy: { createdAt: 'asc' } },
      likes: true,
    },
  });
  return NextResponse.json({ post: serializePost(post) });
});

export function serializePost(p) {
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
