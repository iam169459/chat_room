# 💜 Purple Chat

A Facebook-style full-stack social network with **real-time chat**, built with Next.js, Socket.IO and Prisma. Works with **SQLite (zero-config), PostgreSQL, MySQL, and MongoDB**.

---

## ✨ Features

### 🔐 Accounts & Authentication
- Register with email, username, display name and password
- Passwords hashed with **bcrypt**, sessions via **JWT in an httpOnly cookie**
- Persistent login (30-day sessions), logout
- Input validation with friendly, readable error messages
- Session restore on page refresh (`/api/auth/me`)

### 📰 Home Page & News Feed (`/`)
The home page **is the feed**:
- **Post composer** — "What's on your mind…" box with optional photo upload
- **News feed** shows your posts plus posts from all your friends, newest first
- **5 emoji reactions** — 👍 like, ❤️ love, 😂 haha, 😮 wow, 😢 sad (toggle on/off, switch reactions)
- **Comments** — expandable comment thread on every post, live count of reactions & comments
- **Delete your own posts** (post + its comments/likes are removed)
- Photo posts render full-width images

### 👤 Profiles (`/profile/<username>`)
- **Cover photo** and **avatar** with image upload (camera buttons in edit mode)
- Editable display name and bio
- Join date, username (`@handle`)
- All of that user's posts with full interaction (react/comment)
- Action buttons depending on relationship: **Add Friend / Request sent / ✓ Friends** and **💬 Message** (opens a DM)

### 👥 Friends
- **People search** (`/people`) — find users by name or username with live search
- **Send friend requests**, **accept** or **decline** incoming requests
- **Friends list** (`/friends`) with remove-friend
- Outgoing pending requests shown with status
- Requesting someone who already requested you instantly creates the friendship (mutual accept)
- Friends' posts appear in your feed; friends get online-presence indicators

### 💬 Real-Time Chat (`/chat`) — Socket.IO
- **Group chat rooms** — join any number of rooms, chat with everyone in them
- **1-to-1 direct messages** with any user (started from profile or the chat sidebar)
- **Live message delivery** — messages appear instantly for everyone in the conversation
- **Typing indicators** — "X is typing…" while someone writes
- **Online presence** — green dot + "Online/Offline" status for friends and DM contacts, updated live
- **Message history** — last 100 messages loaded per conversation
- Grouped bubbles (yours right/purple, theirs left), timestamps, avatars
- Sidebar with all rooms, all DMs (with last-message preview), and one-click "start a DM" from your friends list

### 🏛️ Chat Rooms (`/rooms`)
- **Create rooms** — public or **private (invite-code only)**
- **Invite codes** — copy a code from the chat header; anyone can join a private room by pasting it on the Rooms page
- **Discover public rooms** you're not in yet, with member counts, and join in one click
- Room membership is enforced server-side: only members can read or send messages

### 🔔 Notifications (`/notifications`)
Real-time notification system with unread badge in the navbar and toast popups:
- **Friend requests** received
- **Likes** on your posts
- **Comments** on your posts
- **New direct messages**
- Unread counter, unread highlighting, mark-all-read when you open the page
- Click-through: friend requests → Friends page, likes/comments → feed

### 🖼️ Image Uploads
- Avatars, cover photos, post images
- Stored in `public/uploads`, served as static files
- Client-side preview, 5 MB limit, PNG/JPEG/GIF/WebP only, enforced server-side

### 🎨 Design
- Facebook-inspired layout with a **purple design system** (violet primary, gradient logo, lavender accents)
- Custom favicon, responsive layout (sidebar collapses on mobile)
- Toast notifications, loading states, empty states

---

## 🚀 Quick Start (zero config)

```bash
npm install
npm run dev       # http://localhost:3000
```

That's it. With no environment variables the app uses a built-in **SQLite** database (`prisma/dev.db`) that is **created automatically on first start** — no `.env`, no manual database steps.

**Try real-time chat:** open the app in two browsers (one incognito), register two accounts, add each other as friends, and watch messages, typing indicators, and notifications appear instantly.

### Production

```bash
npm run build
npm start         # NODE_ENV=production node server.js
```

Set `JWT_SECRET` to a long random string in production.

---

## 🗄️ Database — SQLite, PostgreSQL, MySQL & MongoDB

Set `DATABASE_URL` and (re)start the app — everything else is automatic. On startup the app detects the database type from the connection string, picks the matching Prisma schema, syncs the database, and regenerates the client.

```bash
# PostgreSQL (Neon, Supabase, Railway, self-hosted...)
DATABASE_URL="postgresql://user:password@host:5432/purple_chat" npm run dev

# MySQL / MariaDB
DATABASE_URL="mysql://user:password@host:3306/purple_chat" npm run dev

# MongoDB (Atlas or self-hosted)
DATABASE_URL="mongodb+srv://user:password@cluster.mongodb.net/purple_chat" npm run dev

# SQLite (default when unset)
DATABASE_URL="file:./dev.db"
```

Run the setup on its own anytime with `npm run setup` (or the older alias `npm run db:push`).

**Production databases:** set `SKIP_DB_PUSH=1` to disable automatic schema sync and use `prisma migrate deploy` instead. All options are documented in `.env.example`.

---

---

## ▲ Deploying to Vercel

The app is fully Vercel-compatible. Three things to know:

1. **Use a hosted database** — SQLite does not persist on Vercel's serverless filesystem. Create a free database ([Neon](https://neon.tech) for PostgreSQL or [MongoDB Atlas](https://www.mongodb.com/atlas)), then in Vercel → **Settings → Environment Variables** add:
   - `DATABASE_URL` = your connection string
   - `JWT_SECRET` = a long random string
2. **Create the tables once** — from your machine, with the same `DATABASE_URL`:
   ```bash
   npm run setup
   ```
3. **Deploy** — import the repo in Vercel and deploy (zero config; the Next.js build is auto-detected).

**Real-time behavior on Vercel:** Vercel serverless functions can't host persistent WebSocket servers, so the app **automatically falls back to fast HTTP polling** (~2.5s) for chat messages and DB-backed presence for online indicators. Typing indicators require WebSockets and are only shown when a real-time server is available. For fully instant, socket-powered realtime, deploy to any Node host (Railway, Render, Fly.io, your VPS) with the same `npm run build && npm start` — the same code runs in both modes with no changes.

**Health check:** visit `/api/health` on your deployment to verify the database connection and see setup hints.

**Images** are stored in the database (not the filesystem), so avatar/cover/post uploads work identically on Vercel and Node hosts.

---

## 🧭 Pages

| Page | Route | What it does |
|---|---|---|
| Login | `/login` | Email + password sign-in |
| Register | `/register` | Create an account |
| **Home / Feed** | `/` | Post composer + news feed with reactions & comments |
| Chat | `/chat` | Rooms + DMs, typing indicators, presence (`?room=<id>` or `?dm=<userId>`) |
| Rooms | `/rooms` | Create rooms, join by invite code, discover public rooms |
| Friends | `/friends` | Requests (accept/decline), friends list, sent requests |
| People | `/people` | Search all users and add friends |
| Profile | `/profile/<username>` | Avatar/cover, bio, posts, friend & message actions |
| Notifications | `/notifications` | Full notification history with read state |

## 🔌 API Overview (29 routes)

| Area | Endpoints |
|---|---|
| Auth | `POST /api/auth/register` · `POST /api/auth/login` · `POST /api/auth/logout` · `GET /api/auth/me` |
| Users | `GET /api/users/search?q=` · `GET /api/users/[username]` (profile + posts + friendship state) · `PUT /api/profile` |
| Friends | `POST /api/friends/request` · `POST /api/friends/respond` · `GET /api/friends/list` · `POST /api/friends/delete` |
| Posts | `GET /api/posts` (feed) · `POST /api/posts` · `DELETE /api/posts/[id]` · `POST /api/posts/[id]/like` · `POST /api/posts/[id]/comments` |
| Rooms | `GET/POST /api/rooms` · `POST /api/rooms/[id]/join` · `POST /api/rooms/join-by-code` · `GET /api/rooms/[id]/messages` · `GET /api/rooms/[id]/members` |
| DMs | `GET/POST /api/dms` · `GET /api/dms/[userId]/messages` |
| Notifications | `GET /api/notifications` · `POST /api/notifications/read` |
| Messaging | `POST /api/messages` — REST send used automatically when WebSockets are unavailable (e.g. Vercel) |
| Presence | `GET/POST /api/presence` — DB-backed online status (works on serverless) |
| Uploads | `POST /api/upload` (multipart, images only) · `GET /api/uploads/[id]` — images stored in the database |
| Diagnostics | `GET /api/health` — verifies the database connection |

All endpoints require the session cookie except auth register/login, and every mutation is authorized server-side (e.g., only room members can read/send room messages, only post authors can delete).

## ⚡ Real-Time Events (Socket.IO)

| Event | Direction | Purpose |
|---|---|---|
| `room:join` | client → server | Join a room's live channel (membership checked) |
| `chat:message` | both | Send/receive room and DM messages (persisted to DB) |
| `chat:typing` | client → server | Broadcast typing indicators |
| `presence:update` | server → clients | Online/offline status of users |
| `notification:new` | server → client | Live friend requests, likes, comments, messages |
| `friend:accepted` | server → client | Toast when a friend request is accepted |

Authentication happens automatically via the session cookie. Server code lives in `server.js`; the client connection is managed in `components/AuthProvider.js`.

---

## 🗂️ Project Structure

```
server.js               # Custom HTTP server: Next.js + Socket.IO wiring + auto DB setup
scripts/setup-db.js     # Universal database setup (SQLite / Postgres / MySQL / MongoDB)
prisma/schema.prisma    # SQLite schema (default)
prisma/schemas/         # PostgreSQL / MySQL / MongoDB schema variants
lib/                    # auth (JWT + cookies), prisma client, socket emit helpers
app/api/                # 25 REST API routes
app/                    # 9 pages (feed, chat, rooms, profile, friends, people, notifications…)
components/             # AuthProvider (auth + socket + toasts), Navbar, PostCard
public/uploads/         # User-uploaded images
```

## 🧰 Tech Stack

- **Next.js 14** (App Router, React 18) — frontend + API routes
- **Socket.IO** — real-time layer on a custom Node server
- **Prisma** — database: SQLite (zero-config default), PostgreSQL, MySQL or MongoDB via `DATABASE_URL`
- **JWT + bcryptjs** — authentication
- **Plain CSS** — purple design system, no UI framework dependencies
