import { NextResponse } from 'next/server';

export function isDbConfigured() {
  return Boolean(process.env.DATABASE_URL);
}

export function friendlyDbError(err) {
  if (!isDbConfigured()) {
    const vercelNote = process.env.VERCEL
      ? ' On Vercel, SQLite is not supported — add a free hosted database (Neon for PostgreSQL or MongoDB Atlas) and set DATABASE_URL in Vercel → Settings → Environment Variables. See the "Deploy to Vercel" section of the README.'
      : '';
    return 'Database not configured — set DATABASE_URL in your environment.' + vercelNote;
  }
  const msg = String(err?.message || '');
  if (msg.includes("Can't reach database") || msg.includes('ECONNREFUSED') || err?.code === 'P1001') {
    return 'Cannot reach the database server — check that DATABASE_URL is correct and the database is running.';
  }
  if (msg.includes('Authentication failed') || err?.code === 'P1010') {
    return 'Database authentication failed — check the user and password in DATABASE_URL.';
  }
  if (msg.includes('does not exist in the current database') || err?.code === 'P2021') {
    return 'The database is reachable but its tables are missing — run `npm run setup` once with the same DATABASE_URL.';
  }
  if (process.env.VERCEL) {
    return 'Database error — on Vercel make sure DATABASE_URL points to a hosted PostgreSQL/MySQL/MongoDB database (SQLite does not work on Vercel).';
  }
  return 'Database error — make sure the database is set up (npm run setup).';
}

export function dbErrorResponse(err) {
  console.error('DB error:', err?.message || err);
  return NextResponse.json({ error: friendlyDbError(err) }, { status: 500 });
}

export function withDb(handler) {
  return async (...args) => {
    try {
      return await handler(...args);
    } catch (err) {
      const digest = typeof err?.digest === 'string' ? err.digest : '';
      if (digest.startsWith('DYNAMIC_SERVER_USAGE') || digest.startsWith('NEXT_REDIRECT') || digest.startsWith('NEXT_STATIC')) {
        throw err;
      }
      return dbErrorResponse(err);
    }
  };
}
