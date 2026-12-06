'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/AuthProvider';
import Navbar from '@/components/Navbar';
import PostCard from '@/components/PostCard';

export default function FeedPage() {
  const { user, loading, socket } = useAuth();
  const router = useRouter();
  const [posts, setPosts] = useState([]);
  const [content, setContent] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef();

  useEffect(() => {
    if (!loading && !user) router.push('/login');
  }, [user, loading, router]);

  const loadPosts = useCallback(async () => {
    const res = await fetch('/api/posts');
    if (res.ok) {
      const data = await res.json();
      setPosts(data.posts);
    }
  }, []);

  useEffect(() => {
    if (user) loadPosts();
  }, [user, loadPosts]);

  const uploadFile = async file => {
    setUploading(true);
    const form = new FormData();
    form.append('file', file);
    const res = await fetch('/api/upload', { method: 'POST', body: form });
    setUploading(false);
    if (res.ok) {
      const data = await res.json();
      setImageUrl(data.url);
    } else {
      const data = await res.json().catch(() => ({}));
      setError(data.error || 'Upload failed');
    }
  };

  const createPost = async e => {
    e.preventDefault();
    if (!content.trim() && !imageUrl) return;
    setPosting(true);
    setError('');
    const res = await fetch('/api/posts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content, imageUrl }),
    });
    setPosting(false);
    if (res.ok) {
      setContent('');
      setImageUrl('');
      loadPosts();
    } else {
      const data = await res.json().catch(() => ({}));
      setError(data.error || 'Failed to post');
    }
  };

  if (loading || !user) return <div className="page-loading">Loading…</div>;

  return (
    <>
      <Navbar />
      <main className="container feed-container">
        <div className="card composer">
          <div className="composer-top">
            <img src={user.avatarUrl || fallbackAvatar(user.displayName)} alt="" className="avatar" style={{ width: 44, height: 44 }} onError={e => { e.target.style.display = 'none'; }} />
            <textarea
              value={content}
              onChange={e => setContent(e.target.value)}
              placeholder={`What's on your mind, ${user.displayName.split(' ')[0]}?`}
              rows={2}
            />
          </div>
          {imageUrl && (
            <div className="composer-preview">
              <img src={imageUrl} alt="" />
              <button onClick={() => setImageUrl('')} className="btn btn-ghost btn-sm">✕ Remove</button>
            </div>
          )}
          {error && <div className="form-error">{error}</div>}
          <div className="composer-actions">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              hidden
              onChange={e => e.target.files?.[0] && uploadFile(e.target.files[0])}
            />
            <button className="btn btn-ghost" onClick={() => fileRef.current?.click()} disabled={uploading}>
              {uploading ? 'Uploading…' : '🖼 Photo'}
            </button>
            <button className="btn btn-primary" onClick={createPost} disabled={posting || (!content.trim() && !imageUrl)}>
              {posting ? 'Posting…' : 'Post'}
            </button>
          </div>
        </div>

        {posts.length === 0 && (
          <div className="card empty-state">
            <h3>No posts yet</h3>
            <p>Create the first post or add friends from <a href="/people">People</a> to see their posts here.</p>
          </div>
        )}

        {posts.map(p => (
          <PostCard
            key={p.id}
            post={p}
            onUpdated={loadPosts}
            onDeleted={id => setPosts(prev => prev.filter(x => x.id !== id))}
          />
        ))}
      </main>
    </>
  );
}

function fallbackAvatar(name) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="44" height="44"><rect width="100%" height="100%" fill="#5865f2"/><text x="50%" y="50%" fill="white" font-size="22" text-anchor="middle" dominant-baseline="central" font-family="sans-serif">${(name || '?')[0].toUpperCase()}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
