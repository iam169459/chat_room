'use client';

import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { io } from 'socket.io-client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [socket, setSocket] = useState(null);
  const [socketHealthy, setSocketHealthy] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState(new Set());
  const [dbOnlineUsers, setDbOnlineUsers] = useState(new Set());
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [notificationFeed, setNotificationFeed] = useState([]);
  const [toasts, setToasts] = useState([]);
  const socketRef = useRef(null);
  const router = useRouter();

  const pushToast = useCallback(t => {
    const id = Math.random().toString(36).slice(2);
    setToasts(prev => [...prev, { id, ...t }]);
    setTimeout(() => setToasts(prev => prev.filter(x => x.id !== id)), 5000);
  }, []);

  const refreshNotifications = useCallback(async () => {
    try {
      const res = await fetch('/api/notifications');
      if (res.ok) {
        const data = await res.json();
        setUnreadNotifications(data.unread);
      }
    } catch {}
  }, []);

  useEffect(() => {
    fetch('/api/auth/me')
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        if (data?.user) setUser(data.user);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!user) return;
    refreshNotifications();

    const s = io({ withCredentials: true, reconnectionAttempts: 5, reconnectionDelay: 3000 });
    socketRef.current = s;
    setSocket(s);

    s.on('connect', () => setSocketHealthy(true));
    s.on('disconnect', () => setSocketHealthy(false));
    s.on('connect_error', () => setSocketHealthy(false));

    s.on('notification:new', n => {
      setUnreadNotifications(v => v + 1);
      setNotificationFeed(prev => [n, ...prev]);
      const text = {
        friend_request: 'sent you a friend request',
        like: 'liked your post',
        comment: 'commented on your post',
        message: 'sent you a message',
      }[n.type] || 'notified you';
      pushToast({ title: n.actor?.displayName || 'Someone', text });
    });

    s.on('friend:accepted', d => {
      pushToast({ title: d.user?.displayName || 'Someone', text: 'accepted your friend request 🎉' });
    });

    s.on('presence:update', ({ userId, online }) => {
      setOnlineUsers(prev => {
        const next = new Set(prev);
        if (online) next.add(userId);
        else next.delete(userId);
        return next;
      });
    });

    const heartbeat = setInterval(() => {
      fetch('/api/presence', { method: 'POST' }).catch(() => {});
      fetch('/api/presence')
        .then(res => (res.ok ? res.json() : null))
        .then(data => {
          if (data?.onlineIds) setDbOnlineUsers(new Set(data.onlineIds));
        })
        .catch(() => {});
    }, 30000);
    heartbeat();

    return () => {
      s.disconnect();
      socketRef.current = null;
      clearInterval(heartbeat);
    };
  }, [user, refreshNotifications, pushToast]);

  const login = async (email, password) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await readJson(res);
    if (!res.ok) throw new Error(data.error || 'Login failed');
    setUser(data.user);
    router.push('/');
  };

  const register = async (email, username, displayName, password) => {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, username, displayName, password }),
    });
    const data = await readJson(res);
    if (!res.ok) throw new Error(data.error || 'Registration failed');
    setUser(data.user);
    router.push('/');
  };

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    router.push('/login');
  };

  const isOnline = id => onlineUsers.has(id) || dbOnlineUsers.has(id);

  return (
    <AuthContext.Provider
      value={{
        user, loading, socket, socketHealthy, login, register, logout,
        isOnline, unreadNotifications, setUnreadNotifications,
        notificationFeed, refreshNotifications, toasts,
      }}
    >
      {children}
      <div className="toast-container">
        {toasts.map(t => (
          <div key={t.id} className="toast">
            <strong>{t.title}</strong> {t.text}
          </div>
        ))}
      </div>
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

export async function readJson(res) {
  try {
    return await res.json();
  } catch {
    return {};
  }
}
