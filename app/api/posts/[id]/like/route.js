import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { emitToUser } from '@/lib/emit';
import { withDb } from '@/lib/db-errors';

export const dynamic = 'force-dynamic';

export const POST = withDb(async (req, { params }) => {
  const me = await getAuthUser(req);
  if (!me) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { reaction } = await req.json().catch(() => ({}));
  const post = await prisma.post.findUnique({ where: { id: params.id } });
  if (!post) return NextResponse.json({ error: 'Post not found' }, { status: 404 });

  const existing = await prisma.like.findUnique({
    where: { postId_userId: { postId: post.id, userId: me.id } },
  });
  if (existing && existing.reaction === (reaction || 'like')) {
    await prisma.like.delete({ where: { id: existing.id } });
    return NextResponse.json({ liked: false });
  }
  if (existing) {
    await prisma.like.update({ where: { id: existing.id }, data: { reaction: reaction || 'like' } });
  } else {
    await prisma.like.create({ data: { postId: post.id, userId: me.id, reaction: reaction || 'like' } });
    if (post.authorId !== me.id) {
      await prisma.notification.create({
        data: { userId: post.authorId, type: 'like', actorId: me.id, payload: JSON.stringify({ postId: post.id }) },
      });
      emitToUser(post.authorId, 'notification:new', {
        type: 'like',
        actor: { id: me.id, username: me.username, displayName: me.displayName, avatarUrl: me.avatarUrl },
        payload: { postId: post.id },
      });
    }
  }
  return NextResponse.json({ liked: true, reaction: reaction || 'like' });
});
