'use client';

import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/components/AuthProvider';
import Navbar from '@/components/Navbar';
import { Avatar } from '@/components/Navbar';

function ChatInner() {
  const { user, loading, socket, socketHealthy, isOnline } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const dmUserId = searchParams.get('dm');
  const roomIdParam = searchParams.get('room');

  const [rooms, setRooms] = useState([]);
  const [dms, setDms] = useState([]);
  const [friends, setFriends] = useState([]);
  const [active, setActive] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [typingUsers, setTypingUsers] = useState([]);
  const [roomMembers, setRoomMembers] = useState([]);
  const messagesEndRef = useRef(null);
  const typingTimer = useRef(null);

  useEffect(() => {
    if (!loading && !user) router.push('/login');
  }, [user, loading, router]);

  const loadLists = useCallback(async () => {
    const [roomsRes, dmsRes, friendsRes] = await Promise.all([
      fetch('/api/rooms'),
      fetch('/api/dms'),
      fetch('/api/friends/list'),
    ]);
    if (roomsRes.ok) setRooms((await roomsRes.json()).myRooms);
    if (dmsRes.ok) setDms((await dmsRes.json()).chats);
    if (friendsRes.ok) setFriends((await friendsRes.json()).friends);
  }, []);

  useEffect(() => {
    if (user) loadLists();
  }, [user, loadLists]);

  useEffect(() => {
    if (!user || !socket) return;
    let cancelled = false;

    const open = async () => {
      if (dmUserId) {
        const res = await fetch(`/api/dms/${dmUserId}/messages`);
        if (!res.ok || cancelled) return;
        const data = await res.json();
        const u = friends.find(f => f.id === dmUserId);
        setActive({ type: 'dm', id: data.chatId, otherId: dmUserId, name: u?.displayName || 'Direct message', other: u });
        setMessages(data.messages);
      } else if (roomIdParam) {
        const [msgRes, roomRes] = await Promise.all([
          fetch(`/api/rooms/${roomIdParam}/messages`),
          fetch(`/api/rooms/${roomIdParam}/members`),
        ]);
        if (cancelled) return;
        if (msgRes.status === 403 || msgRes.status === 404) {
          router.push('/chat');
          return;
        }
        if (msgRes.ok) setMessages((await msgRes.json()).messages);
        if (roomRes.ok) setRoomMembers((await roomRes.json()).members);
        const room = rooms.find(r => r.id === roomIdParam);
        setActive({ type: 'room', id: roomIdParam, name: room?.name || 'Room', inviteCode: room?.inviteCode });
      } else {
        setActive(null);
        setMessages([]);
      }
      setTypingUsers([]);
    };
    open();
    return () => {
      cancelled = true;
    };
  }, [user, socket, dmUserId, roomIdParam, rooms, friends, router]);

  useEffect(() => {
    if (!socket || !active) return;
    const onMessage = msg => {
      const matches =
        (active.type === 'room' && msg.roomId === active.id) ||
        (active.type === 'dm' && msg.directChatId === active.id);
      if (matches) {
        setMessages(prev => (prev.some(m => m.id === msg.id) ? prev : [...prev, msg]));
        setTypingUsers(prev => prev.filter(t => t.id !== msg.sender.id));
      }
      if (msg.directChatId && msg.sender.id !== user.id) loadLists();
    };
    const onTyping = ({ roomId, directChatId, user: tUser }) => {
      const matches =
        (active.type === 'room' && roomId === active.id) ||
        (active.type === 'dm' && directChatId === active.id);
      if (!matches || tUser.id === user.id) return;
      setTypingUsers(prev => (prev.some(t => t.id === tUser.id) ? prev : [...prev, tUser]));
      setTimeout(() => setTypingUsers(prev => prev.filter(t => t.id !== tUser.id)), 3000);
    };
    socket.on('chat:message', onMessage);
    socket.on('chat:typing', onTyping);
    return () => {
      socket.off('chat:message', onMessage);
      socket.off('chat:typing', onTyping);
    };
  }, [socket, active, user, loadLists]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typingUsers]);

  useEffect(() => {
    if (!socket || !socketHealthy || active?.type !== 'room') return;
    socket.emit('room:join', active.id, () => {});
  }, [socket, socketHealthy, active]);

  useEffect(() => {
    if (!active || socketHealthy) return;
    let cancelled = false;
    const poll = async () => {
      try {
        const url = active.type === 'room' ? `/api/rooms/${active.id}/messages` : `/api/dms/${active.otherId}/messages`;
        const res = await fetch(url);
        if (!res.ok || cancelled) return;
        const data = await res.json();
        setMessages(prev => {
          const seen = new Set(prev.map(m => m.id));
          const fresh = (data.messages || []).filter(m => !seen.has(m.id));
          return fresh.length ? [...prev, ...fresh] : prev;
        });
      } catch {}
    };
    const t = setInterval(poll, 2500);
    return () => {
      cancelled = true;
      clearInterval(t);
    };
  }, [active, socketHealthy]);

  const sendMessage = async e => {
    e.preventDefault();
    const content = input.trim();
    if (!content || !active) return;
    const payload = active.type === 'room' ? { roomId: active.id, content } : { directChatId: active.id, content };
    setInput('');
    if (socket && socketHealthy) {
      socket.emit('chat:message', payload, res => {
        if (res?.ok) setMessages(prev => (prev.some(m => m.id === res.message.id) ? prev : [...prev, res.message]));
        else fetch('/api/messages', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
          .then(r => (r.ok ? r.json() : null))
          .then(d => d?.message && setMessages(prev => (prev.some(m => m.id === d.message.id) ? prev : [...prev, d.message])))
          .catch(() => {});
      });
    } else {
      try {
        const res = await fetch('/api/messages', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (res.ok && data.message) {
          setMessages(prev => (prev.some(m => m.id === data.message.id) ? prev : [...prev, data.message]));
        } else {
          setInput(content);
          alert(data.error || 'Could not send the message');
        }
      } catch {
        setInput(content);
        alert('Network error — could not send the message');
      }
    }
  };

  const onInputChange = e => {
    setInput(e.target.value);
    if (!socket || !active || !socketHealthy) return;
    if (!typingTimer.current) {
      socket.emit('chat:typing', active.type === 'room' ? { roomId: active.id } : { directChatId: active.id });
      typingTimer.current = setTimeout(() => {
        typingTimer.current = null;
      }, 2000);
    }
  };

  const startDm = async userId => {
    const res = await fetch('/api/dms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId }),
    });
    if (res.ok) router.push(`/chat?dm=${userId}`);
  };

  if (loading || !user) return <div className="page-loading">Loading…</div>;

  return (
    <>
      <Navbar />
      <div className="chat-layout">
        <aside className="chat-sidebar">
          <h3 className="sidebar-title">Chat Rooms</h3>
          {rooms.length === 0 && <p className="muted sidebar-hint">No rooms yet — visit <Link href="/rooms">Rooms</Link>.</p>}
          {rooms.map(r => (
            <Link key={r.id} href={`/chat?room=${r.id}`} className={`chat-item ${active?.type === 'room' && active.id === r.id ? 'active' : ''}`}>
              <span className="chat-item-icon">🏛️</span>
              <div>
                <div className="chat-item-name">{r.name}</div>
                <div className="chat-item-sub">{r.memberCount} members</div>
              </div>
            </Link>
          ))}
          <h3 className="sidebar-title">Direct Messages</h3>
          {dms.length === 0 && <p className="muted sidebar-hint">Message a friend to start a DM.</p>}
          {dms.map(c => (
            <Link key={c.id} href={`/chat?dm=${c.otherId}`} className={`chat-item ${active?.type === 'dm' && active.otherId === c.otherId ? 'active' : ''}`}>
              <span className={`presence-dot ${isOnline(c.otherId) ? 'online' : ''}`} />
              {c.other && <Avatar user={c.other} size={32} />}
              <div>
                <div className="chat-item-name">{c.other?.displayName || 'Unknown'}</div>
                <div className="chat-item-sub">{c.lastMessage ? c.lastMessage.content.slice(0, 30) : 'Say hi 👋'}</div>
              </div>
            </Link>
          ))}
          <h3 className="sidebar-title">Start a DM</h3>
          {friends.map(f => (
            <button key={f.id} className="chat-item as-button" onClick={() => startDm(f.id)}>
              <span className={`presence-dot ${isOnline(f.id) ? 'online' : ''}`} />
              <Avatar user={f} size={32} />
              <div className="chat-item-name">{f.displayName}</div>
            </button>
          ))}
        </aside>

        <section className="chat-main">
          {!active ? (
            <div className="chat-placeholder">
              <div className="chat-placeholder-icon">💬</div>
              <h3>Select a conversation</h3>
              <p>Pick a room or friend from the sidebar to start chatting in real time.</p>
            </div>
          ) : (
            <>
              <header className="chat-header">
                <div className="chat-header-info">
                  {active.type === 'dm' && active.other ? (
                    <>
                      <Avatar user={active.other} size={36} />
                      <div>
                        <Link href={`/profile/${active.other.username}`} className="chat-header-name">{active.other.displayName}</Link>
                        <span className={`chat-header-status ${isOnline(active.other.id) ? 'online' : ''}`}>
                          {isOnline(active.other.id) ? '● Online' : '○ Offline'}
                        </span>
                      </div>
                    </>
                  ) : (
                    <>
                      <span className="chat-item-icon big">🏛️</span>
                      <div>
                        <span className="chat-header-name">{active.name}</span>
                        <span className="chat-header-status">{roomMembers.length} members</span>
                      </div>
                    </>
                  )}
                </div>
                {active.type === 'room' && active.inviteCode && (
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => {
                      navigator.clipboard?.writeText(active.inviteCode);
                      alert(`Invite code copied: ${active.inviteCode}`);
                    }}
                  >
                    🔗 Invite code
                  </button>
                )}
              </header>

              <div className="chat-messages">
                {messages.length === 0 && <div className="muted chat-empty-hint">No messages yet. Say hello!</div>}
                {messages.map(m => {
                  const mine = m.sender.id === user.id;
                  return (
                    <div key={m.id} className={`chat-msg ${mine ? 'mine' : ''}`}>
                      {!mine && <Avatar user={m.sender} size={28} />}
                      <div className="chat-bubble">
                        {!mine && <span className="chat-msg-author">{m.sender.displayName}</span>}
                        <div className="chat-msg-text">{m.content}</div>
                        <span className="chat-msg-time">{new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                    </div>
                  );
                })}
                {typingUsers.length > 0 && (
                  <div className="chat-typing">
                    {typingUsers.map(t => t.displayName).join(', ')} {typingUsers.length === 1 ? 'is' : 'are'} typing…
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              <form className="chat-input" onSubmit={sendMessage}>
                <input value={input} onChange={onInputChange} placeholder="Type a message…" autoFocus />
                <button className="btn btn-primary" disabled={!input.trim()}>Send</button>
              </form>
            </>
          )}
        </section>
      </div>
    </>
  );
}

export default function ChatPage() {
  return (
    <Suspense fallback={<div className="page-loading">Loading…</div>}>
      <ChatInner />
    </Suspense>
  );
}
