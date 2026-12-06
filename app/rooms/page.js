'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/AuthProvider';
import Navbar from '@/components/Navbar';

export default function RoomsPage() {
  const { user, loading, socket } = useAuth();
  const router = useRouter();
  const [myRooms, setMyRooms] = useState([]);
  const [discover, setDiscover] = useState([]);
  const [name, setName] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const res = await fetch('/api/rooms');
    if (res.ok) {
      const data = await res.json();
      setMyRooms(data.myRooms);
      setDiscover(data.discover);
    }
  }, []);

  useEffect(() => {
    if (!loading && !user) router.push('/login');
    if (user) load();
  }, [user, loading, router, load]);

  const createRoom = async e => {
    e.preventDefault();
    setError('');
    const res = await fetch('/api/rooms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, isPrivate }),
    });
    if (res.ok) {
      const data = await res.json();
      setName('');
      setIsPrivate(false);
      load();
      router.push(`/chat?room=${data.room.id}`);
    } else {
      const data = await res.json().catch(() => ({}));
      setError(data.error || 'Failed to create room');
    }
  };

  const joinRoom = async id => {
    await fetch(`/api/rooms/${id}/join`, { method: 'POST' });
    router.push(`/chat?room=${id}`);
  };

  const joinByCode = async e => {
    e.preventDefault();
    setError('');
    const res = await fetch('/api/rooms/join-by-code', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code }),
    });
    if (res.ok) {
      const data = await res.json();
      setCode('');
      router.push(`/chat?room=${data.room.id}`);
    } else {
      const data = await res.json().catch(() => ({}));
      setError(data.error || 'Failed to join');
    }
  };

  if (loading || !user) return <div className="page-loading">Loading…</div>;

  return (
    <>
      <Navbar />
      <main className="container">
        <h2 className="section-title">My Rooms</h2>
        {myRooms.length === 0 && <div className="card empty-state"><p>You haven't joined any rooms yet.</p></div>}
        {myRooms.map(r => (
          <div key={r.id} className="card room-row">
            <span className="chat-item-icon">🏛️</span>
            <div className="user-row-info">
              <span className="user-row-name">{r.name}</span>
              <span className="user-row-sub">{r.memberCount} members · {r.isPrivate ? '🔒 Private' : '🌐 Public'} · Code: {r.inviteCode}</span>
            </div>
            <button className="btn btn-primary btn-sm" onClick={() => router.push(`/chat?room=${r.id}`)}>Open</button>
          </div>
        ))}

        <div className="rooms-create-grid">
          <form className="card" onSubmit={createRoom}>
            <h3>Create a Room</h3>
            <input value={name} onChange={e => setName(e.target.value)} placeholder="Room name" required />
            <label className="checkbox-row">
              <input type="checkbox" checked={isPrivate} onChange={e => setIsPrivate(e.target.checked)} />
              Private room (invite code only)
            </label>
            {error && <div className="form-error">{error}</div>}
            <button className="btn btn-primary btn-block" disabled={!name.trim()}>Create Room</button>
          </form>
          <form className="card" onSubmit={joinByCode}>
            <h3>Join with Invite Code</h3>
            <input value={code} onChange={e => setCode(e.target.value)} placeholder="Paste invite code" required />
            <button className="btn btn-success btn-block">Join Room</button>
          </form>
        </div>

        <h2 className="section-title">Discover Public Rooms</h2>
        {discover.length === 0 && <div className="card empty-state"><p>No public rooms to discover yet — create the first one!</p></div>}
        {discover.map(r => (
          <div key={r.id} className="card room-row">
            <span className="chat-item-icon">🌐</span>
            <div className="user-row-info">
              <span className="user-row-name">{r.name}</span>
              <span className="user-row-sub">{r.memberCount} members</span>
            </div>
            <button className="btn btn-primary btn-sm" onClick={() => joinRoom(r.id)}>Join</button>
          </div>
        ))}
      </main>
    </>
  );
}
