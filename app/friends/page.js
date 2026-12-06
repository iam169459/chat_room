'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/AuthProvider';
import Navbar from '@/components/Navbar';
import { Avatar } from '@/components/Navbar';

export default function FriendsPage() {
  const { user, loading, refreshNotifications } = useAuth();
  const router = useRouter();
  const [data, setData] = useState(null);

  const load = useCallback(async () => {
    const res = await fetch('/api/friends/list');
    if (res.ok) setData(await res.json());
  }, []);

  useEffect(() => {
    if (!loading && !user) router.push('/login');
    if (user) load();
  }, [user, loading, router, load]);

  const respond = async (requestId, action) => {
    await fetch('/api/friends/respond', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requestId, action }),
    });
    load();
    refreshNotifications();
  };

  const remove = async userId => {
    if (!confirm('Remove this friend?')) return;
    await fetch('/api/friends/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId }),
    });
    load();
  };

  if (loading || !user) return <div className="page-loading">Loading…</div>;

  return (
    <>
      <Navbar />
      <main className="container">
        <h2 className="section-title">Friend Requests</h2>
        {data?.incoming?.length === 0 && <div className="card empty-state"><p>No pending requests.</p></div>}
        {data?.incoming?.map(r => (
          <div key={r.requestId} className="card user-row">
            <Avatar user={r.user} size={48} />
            <div className="user-row-info">
              <Link href={`/profile/${r.user.username}`} className="user-row-name">{r.user.displayName}</Link>
              <span className="user-row-sub">@{r.user.username}</span>
            </div>
            <div className="user-row-actions">
              <button className="btn btn-primary btn-sm" onClick={() => respond(r.requestId, 'accept')}>Accept</button>
              <button className="btn btn-ghost btn-sm" onClick={() => respond(r.requestId, 'decline')}>Decline</button>
            </div>
          </div>
        ))}

        <h2 className="section-title">My Friends ({data?.friends?.length || 0})</h2>
        {data?.friends?.length === 0 && <div className="card empty-state"><p>No friends yet. Find people in <a href="/people">People</a>.</p></div>}
        {data?.friends?.map(f => (
          <div key={f.id} className="card user-row">
            <Avatar user={f} size={48} />
            <div className="user-row-info">
              <Link href={`/profile/${f.username}`} className="user-row-name">{f.displayName}</Link>
              <span className="user-row-sub">@{f.username}</span>
            </div>
            <div className="user-row-actions">
              <button className="btn btn-ghost btn-sm" onClick={() => remove(f.id)}>Remove</button>
            </div>
          </div>
        ))}

        <h2 className="section-title">Sent Requests</h2>
        {data?.outgoing?.length === 0 && <div className="card empty-state"><p>No outgoing requests.</p></div>}
        {data?.outgoing?.map(r => (
          <div key={r.requestId} className="card user-row">
            <Avatar user={r.user} size={48} />
            <div className="user-row-info">
              <Link href={`/profile/${r.user.username}`} className="user-row-name">{r.user.displayName}</Link>
              <span className="user-row-sub">@{r.user.username}</span>
            </div>
            <span className="muted">Pending…</span>
          </div>
        ))}
      </main>
    </>
  );
}
