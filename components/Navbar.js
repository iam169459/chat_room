'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from './AuthProvider';

export default function Navbar() {
  const { user, logout, unreadNotifications } = useAuth();
  const pathname = usePathname();
  if (!user) return null;

  const links = [
    { href: '/', label: 'Home', icon: '🏠' },
    { href: '/chat', label: 'Chat', icon: '💬' },
    { href: '/friends', label: 'Friends', icon: '👥' },
    { href: '/rooms', label: 'Rooms', icon: '🏛️' },
  ];

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <Link href="/" className="logo">
          Purple<span>Chat</span>
        </Link>
        <div className="nav-links">
          {links.map(l => (
            <Link key={l.href} href={l.href} className={`nav-link ${pathname === l.href ? 'active' : ''}`}>
              <span className="nav-icon">{l.icon}</span>
              <span className="nav-label">{l.label}</span>
            </Link>
          ))}
        </div>
        <div className="nav-right">
          <Link href="/people" className={`nav-link ${pathname === '/people' ? 'active' : ''}`}>
            🔍
          </Link>
          <Link href="/notifications" className={`nav-link ${pathname === '/notifications' ? 'active' : ''}`}>
            🔔
            {unreadNotifications > 0 && <span className="badge">{unreadNotifications}</span>}
          </Link>
          <Link href={`/profile/${user.username}`} className="nav-user">
            <Avatar user={user} size={32} />
            <span className="nav-username">{user.displayName.split(' ')[0]}</span>
          </Link>
          <button onClick={logout} className="btn btn-ghost btn-sm">Logout</button>
        </div>
      </div>
    </nav>
  );
}

export function Avatar({ user, size = 40 }) {
  if (!user) return null;
  if (user.avatarUrl) {
    return <img src={user.avatarUrl} alt={user.displayName} className="avatar" style={{ width: size, height: size }} />;
  }
  const initial = (user.displayName || user.username || '?')[0].toUpperCase();
  return (
    <div
      className="avatar avatar-fallback"
      style={{ width: size, height: size, fontSize: size * 0.45 }}
    >
      {initial}
    </div>
  );
}
