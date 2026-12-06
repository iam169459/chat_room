'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/AuthProvider';
import Navbar from '@/components/Navbar';
import PostCard from '@/components/PostCard';
import { Avatar } from '@/components/Navbar';

export default function ProfilePage({ params }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [data, setData] = useState(null);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({ displayName: '', bio: '', avatarUrl: '', coverUrl: '' });
  const fileRef = useRef();
  const coverRef = useRef();
  const [error, setError] = useState('');

  const loadProfile = useCallback(async () => {
    const res = await fetch(`/api/users/${params.username}`);
    if (res.ok) {
      const d = await res.json();
      setData(d);
      setEditForm({
        displayName: d.user.displayName,
        bio: d.user.bio || '',
        avatarUrl: d.user.avatarUrl || '',
        coverUrl: d.user.coverUrl || '',
      });
    } else {
      setError('User not found');
    }
  }, [params.username]);

  useEffect(() => {
    if (!loading && !user) router.push('/login');
    if (user) loadProfile();
  }, [user, loading, router, loadProfile]);

  const friendAction = async action => {
    const res = await fetch('/api/friends/request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: data.user.id }),
    });
    if (res.ok) loadProfile();
  };

  const startDm = async () => {
    const res = await fetch('/api/dms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: data.user.id }),
    });
    if (res.ok) router.push(`/chat?dm=${data.user.id}`);
  };

  const saveProfile = async () => {
    const res = await fetch('/api/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(editForm),
    });
    if (res.ok) {
      setEditing(false);
      loadProfile();
    }
  };

  const uploadImage = async (file, field) => {
    const form = new FormData();
    form.append('file', file);
    const res = await fetch('/api/upload', { method: 'POST', body: form });
    if (res.ok) {
      const d = await res.json();
      setEditForm(f => ({ ...f, [field]: d.url }));
    }
  };

  if (loading || !user) return <div className="page-loading">Loading…</div>;
  if (!data) return <div className="page-loading">{error || 'Loading…'}</div>;

  const { user: profile, isMe, friendship, posts } = data;

  return (
    <>
      <Navbar />
      <main className="container profile-container">
        <div className="card profile-card">
          <div className="profile-cover" style={profile.coverUrl ? { backgroundImage: `url(${profile.coverUrl})` } : {}}>
            {isMe && (
              <button className="btn btn-ghost btn-sm cover-edit" onClick={() => coverRef.current?.click()}>
                📷 Edit cover
              </button>
            )}
            <input ref={coverRef} type="file" accept="image/*" hidden onChange={e => e.target.files?.[0] && uploadImage(e.target.files[0], 'coverUrl')} />
          </div>
          <div className="profile-main">
            <div className="profile-avatar-wrap">
              <Avatar user={profile} size={120} />
              {isMe && (
                <button className="avatar-edit" onClick={() => fileRef.current?.click()}>📷</button>
              )}
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={e => e.target.files?.[0] && uploadImage(e.target.files[0], 'avatarUrl')} />
            </div>
            <div className="profile-info">
              {editing ? (
                <div className="profile-edit">
                  <input value={editForm.displayName} onChange={e => setEditForm(f => ({ ...f, displayName: e.target.value }))} placeholder="Display name" />
                  <textarea value={editForm.bio} onChange={e => setEditForm(f => ({ ...f, bio: e.target.value }))} placeholder="Bio" rows={2} />
                  <div className="profile-edit-actions">
                    <button className="btn btn-primary btn-sm" onClick={saveProfile}>Save</button>
                    <button className="btn btn-ghost btn-sm" onClick={() => setEditing(false)}>Cancel</button>
                  </div>
                </div>
              ) : (
                <>
                  <h2>{profile.displayName}</h2>
                  <p className="profile-username">@{profile.username}</p>
                  {profile.bio && <p className="profile-bio">{profile.bio}</p>}
                  <p className="profile-joined">Joined {new Date(profile.createdAt).toLocaleDateString()}</p>
                </>
              )}
            </div>
            <div className="profile-actions">
              {isMe && !editing && (
                <button className="btn btn-ghost" onClick={() => setEditing(true)}>✏️ Edit Profile</button>
              )}
              {!isMe && friendship.status === 'none' && (
                <button className="btn btn-primary" onClick={friendAction}>➕ Add Friend</button>
              )}
              {!isMe && friendship.status === 'request_sent' && <button className="btn btn-ghost" disabled>Request sent</button>}
              {!isMe && friendship.status === 'friends' && <button className="btn btn-ghost" disabled>✓ Friends</button>}
              {!isMe && (
                <button className="btn btn-success" onClick={startDm}>💬 Message</button>
              )}
            </div>
          </div>
        </div>

        <h3 className="section-title">{isMe ? 'Your posts' : `${profile.displayName.split(' ')[0]}'s posts`}</h3>
        {posts.length === 0 && <div className="card empty-state"><p>No posts yet.</p></div>}
        {posts.map(p => (
          <PostCard key={p.id} post={p} onUpdated={loadProfile} onDeleted={() => loadProfile()} />
        ))}
      </main>
    </>
  );
}
