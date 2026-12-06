'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/AuthProvider';
import Navbar from '@/components/Navbar';
import { Avatar } from '@/components/Navbar';

export default function PeoplePage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [q, setQ] = useState('');
  const [users, setUsers] = useState([]);
  const [sentTo, setSentTo] = useState(new Set());

  useEffect(() => {
    if (!loading && !user) router.push('/login');
  }, [user, loading, router]);

  useEffect(() => {
    if (!user) return;
    const t = setTimeout(async () => {
      const res = await fetch(`/api/users/search?q=${encodeURIComponent(q)}`);
      if (res.ok) setUsers((await res.json()).users);
    }, 250);
    return () => clearTimeout(t);
  }, [q, user]);

  const addFriend = async userId => {
    const res = await fetch('/api/friends/request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId }),
    });
    if (res.ok) setSentTo(prev => new Set([...prev, userId]));
  };

  if (loading || !user) return <div className="page-loading">Loading…</div>;

  return (
    <>
      <Navbar />
      <main className="container">
        <h2 className="section-title">Find People</h2>
        <input
          className="search-input"
          value={q}
          onChange={e => setQ(e.target.value)}
          placeholder="Search by name or username…"
          autoFocus
        />
        {users.length === 0 && <div className="card empty-state"><p>No users found.</p></div>}
        {users.map(u => (
          <div key={u.id} className="card user-row">
            <Avatar user={u} size={48} />
            <div className="user-row-info">
              <Link href={`/profile/${u.username}`} className="user-row-name">{u.displayName}</Link>
              <span className="user-row-sub">@{u.username}</span>
            </div>
            <div className="user-row-actions">
              <button className="btn btn-primary btn-sm" onClick={() => addFriend(u.id)} disabled={sentTo.has(u.id)}>
                {sentTo.has(u.id) ? 'Request sent' : 'Add Friend'}
              </button>
            </div>
          </div>
        ))}
      </main>
    </>
  );
}
