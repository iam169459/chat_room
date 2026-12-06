'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Avatar } from './Navbar';
import { useAuth } from './AuthProvider';

const REACTIONS = ['like', 'love', 'haha', 'wow', 'sad'];

export default function PostCard({ post, onUpdated, onDeleted }) {
  const { user } = useAuth();
  const [comment, setComment] = useState('');
  const [showComments, setShowComments] = useState(false);
  const [busy, setBusy] = useState(false);

  const myLike = post.likes.find(l => l.userId === user.id);
  const canDelete = post.author.id === user.id;

  const react = async reaction => {
    setBusy(true);
    const res = await fetch(`/api/posts/${post.id}/like`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reaction }),
    });
    setBusy(false);
    if (res.ok && onUpdated) onUpdated();
  };

  const addComment = async e => {
    e.preventDefault();
    if (!comment.trim()) return;
    setBusy(true);
    const res = await fetch(`/api/posts/${post.id}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: comment }),
    });
    setBusy(false);
    if (res.ok) {
      setComment('');
      onUpdated && onUpdated();
    }
  };

  const deletePost = async () => {
    if (!confirm('Delete this post?')) return;
    const res = await fetch(`/api/posts/${post.id}`, { method: 'DELETE' });
    if (res.ok && onDeleted) onDeleted(post.id);
  };

  return (
    <div className="card post-card">
      <div className="post-header">
        <Link href={`/profile/${post.author.username}`}>
          <Avatar user={post.author} size={44} />
        </Link>
        <div className="post-header-info">
          <Link href={`/profile/${post.author.username}`} className="post-author">
            {post.author.displayName}
          </Link>
          <span className="post-time">{timeAgo(post.createdAt)}</span>
        </div>
        {canDelete && (
          <button className="btn btn-ghost btn-sm post-delete" onClick={deletePost}>
            🗑
          </button>
        )}
      </div>
      <div className="post-content">{post.content}</div>
      {post.imageUrl && <img src={post.imageUrl} alt="" className="post-image" />}
      <div className="post-stats">
        <span>{post.likes.length} {post.likes.length === 1 ? 'reaction' : 'reactions'}</span>
        <span>{post.comments.length} {post.comments.length === 1 ? 'comment' : 'comments'}</span>
      </div>
      <div className="post-actions">
        <div className="reactions">
          {REACTIONS.map(r => (
            <button
              key={r}
              disabled={busy}
              className={`reaction-btn ${myLike?.reaction === r ? 'active' : ''}`}
              onClick={() => react(r)}
              title={r}
            >
              {reactionEmoji(r)}
            </button>
          ))}
        </div>
        <button className="post-action" onClick={() => setShowComments(s => !s)}>
          💬 Comment
        </button>
      </div>
      {showComments && (
        <div className="comments">
          {post.comments.map(c => (
            <div key={c.id} className="comment">
              <Avatar user={c.author} size={28} />
              <div className="comment-body">
                <Link href={`/profile/${c.author.username}`} className="comment-author">
                  {c.author.displayName}
                </Link>
                <div className="comment-text">{c.content}</div>
              </div>
            </div>
          ))}
          <form className="comment-form" onSubmit={addComment}>
            <Avatar user={user} size={28} />
            <input
              value={comment}
              onChange={e => setComment(e.target.value)}
              placeholder="Write a comment..."
            />
            <button disabled={busy || !comment.trim()} className="btn btn-primary btn-sm">Send</button>
          </form>
        </div>
      )}
    </div>
  );
}

function reactionEmoji(r) {
  return { like: '👍', love: '❤️', haha: '😂', wow: '😮', sad: '😢' }[r];
}

function timeAgo(date) {
  const s = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 604800) return `${Math.floor(s / 86400)}d ago`;
  return new Date(date).toLocaleDateString();
}
