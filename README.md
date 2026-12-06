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

## Database — works with SQLite, PostgreSQL, MySQL & MongoDB

Zero config by default: with no environment variables the app uses a built-in SQLite database (`prisma/dev.db`) that is created automatically on first start.

To use another database, set `DATABASE_URL` and (re)start the app — everything else is automatic:

```bash
# PostgreSQL (Neon, Supabase, Railway, self-hosted...)
DATABASE_URL="postgresql://user:password@host:5432/purple_chat" npm run dev

# MySQL / MariaDB
DATABASE_URL="mysql://user:password@host:3306/purple_chat" npm run dev

# MongoDB (Atlas or self-hosted)
DATABASE_URL="mongodb+srv://user:password@cluster.mongodb.net/purple_chat" npm run dev
```

On startup the app detects the database type from the connection string, picks the matching Prisma schema, syncs the database, and regenerates the client. You can also run the setup on its own with `npm run setup`.

For hosted production databases, set `SKIP_DB_PUSH=1` to disable automatic schema sync and use `prisma migrate deploy` instead. See `.env.example` for all options.

## Tech Stack

- **Next.js 14** (App Router, React 18) — frontend + API routes
- **Socket.IO** — realtime layer on a custom Node server
- **Prisma** — database: SQLite (zero-config default), PostgreSQL, MySQL or MongoDB via `DATABASE_URL`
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
- With no `DATABASE_URL`, the SQLite file lives at `prisma/dev.db` (auto-created on first start; set `SKIP_DB_PUSH=1` to disable the auto-setup).
