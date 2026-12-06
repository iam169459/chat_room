# Purple Chat — Facebook-style Social Network with Real-time Chat

A full-stack social app: news feed with reactions and comments, friend system, notifications, and real-time group chat rooms + direct messages.

## Features

- 🔐 Email/password auth (JWT httpOnly cookie, bcrypt hashing)
- 👤 Profiles with avatar & cover photo upload, bio, display name
- 👥 Friends: search people, send/accept/decline requests, remove friends
- 📰 News feed: create posts with images, 5 reactions (👍❤️😂😮😢), comments, delete own posts
- 💬 Real-time chat via Socket.IO:
  - Group chat rooms (public + private with invite codes)
  - 1-to-1 direct messages
  - Live typing indicators
  - Online presence indicators
  - Message history
- 🔔 Real-time notifications (friend requests, likes, comments, messages) with unread badge + toasts
- 🖼 Image uploads (avatars, covers, post images) stored in `public/uploads`

## Tech Stack

- **Next.js 14** (App Router, React 18) — frontend + API routes
- **Socket.IO** — realtime layer on a custom Node server
- **Prisma + SQLite** — database (auto-created on first start)
- **JWT + bcryptjs** — authentication

## Getting Started

```bash
npm install
npm run dev       # http://localhost:3000
```

That's it — no environment variables or manual database setup needed. The SQLite database is created automatically the first time the server starts.

Open two different browsers (or one normal + one incognito window), register two accounts, add each other as friends, and watch messages, typing indicators, and notifications appear instantly.

### Production

```bash
npm run build
npm start
```

## Project Structure

```
server.js          # custom HTTP server: Next.js + Socket.IO wiring
prisma/schema.prisma  # data model (users, posts, rooms, messages, ...)
lib/               # auth helpers, prisma client, socket emit helpers
app/api/           # REST API routes (auth, friends, posts, rooms, dms, ...)
app/               # pages (feed, chat, profile, friends, people, rooms, notifications)
components/        # AuthProvider (auth + socket context), Navbar, PostCard
```

## Notes

- Set `JWT_SECRET` env var in production.
- The SQLite file lives at `prisma/dev.db` (auto-created on first start; set `SKIP_DB_PUSH=1` to disable the auto-setup).
