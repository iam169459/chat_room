import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser, publicUser } from '@/lib/auth';
import { emitToUser } from '@/lib/emit';
import { withDb } from '@/lib/db-errors';

export const dynamic = 'force-dynamic';

export const POST = withDb(async (req, { params }) => {
  const me = await getAuthUser(req);
  if (!me) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { content } = await req.json();
  if (!content?.trim()) return NextResponse.json({ error: 'Comment cannot be empty' }, { status: 400 });
  const post = await prisma.post.findUnique({ where: { id: params.id } });
  if (!post) return NextResponse.json({ error: 'Post not found' }, { status: 404 });

  const comment = await prisma.comment.create({
    data: { postId: post.id, authorId: me.id, content: content.trim().slice(0, 1000) },
    include: { author: true },
  });
  if (post.authorId !== me.id) {
    await prisma.notification.create({
      data: { userId: post.authorId, type: 'comment', actorId: me.id, payload: JSON.stringify({ postId: post.id }) },
    });
    emitToUser(post.authorId, 'notification:new', {
      type: 'comment',
      actor: { id: me.id, username: me.username, displayName: me.displayName, avatarUrl: me.avatarUrl },
      payload: { postId: post.id },
    });
  }
  return NextResponse.json({
    comment: { id: comment.id, content: comment.content, createdAt: comment.createdAt, author: publicUser(comment.author) },
  });
});
