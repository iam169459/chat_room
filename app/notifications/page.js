'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/AuthProvider';
import Navbar from '@/components/Navbar';
import { Avatar } from '@/components/Navbar';

const TEXT = {
  friend_request: 'sent you a friend request',
  like: 'liked your post',
  comment: 'commented on your post',
};

export default function NotificationsPage() {
  const { user, loading, setUnreadNotifications, refreshNotifications } = useAuth();
  const router = useRouter();
  const [items, setItems] = useState([]);

  useEffect(() => {
    if (!loading && !user) router.push('/login');
    if (!user) return;
    fetch('/api/notifications')
      .then(res => res.json())
      .then(data => setItems(data.notifications || []))
      .then(() => fetch('/api/notifications/read', { method: 'POST' }))
      .then(() => setUnreadNotifications(0));
  }, [user, loading, router, setUnreadNotifications]);

  const desc = n => {
    if (n.type === 'friend_request') return TEXT.friend_request;
    if (n.type === 'like' || n.type === 'comment') return TEXT[n.type];
    return 'interacted with you';
  };

  const href = n => {
    if (n.type === 'friend_request') return '/friends';
    if (n.payload?.postId) return '/';
    return '#';
  };

  if (loading || !user) return <div className="page-loading">Loading…</div>;

  return (
    <>
      <Navbar />
      <main className="container">
        <h2 className="section-title">Notifications</h2>
        {items.length === 0 && <div className="card empty-state"><p>No notifications yet.</p></div>}
        {items.map(n => (
          <Link key={n.id} href={href(n)} className={`card notif-row ${n.read ? '' : 'unread'}`}>
            <Avatar user={n.actor} size={44} />
            <div className="notif-body">
              <strong>{n.actor.displayName}</strong> {desc(n)}
              <span className="notif-time">{new Date(n.createdAt).toLocaleString()}</span>
            </div>
            {!n.read && <span className="unread-dot" />}
          </Link>
        ))}
      </main>
    </>
  );
}
