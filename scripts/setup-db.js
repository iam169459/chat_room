#!/usr/bin/env node
/**
 * Universal database setup.
 * Detects the database type from DATABASE_URL, picks the matching Prisma
 * schema, syncs the database (where supported) and generates the client.
 *
 *   (nothing set)            -> SQLite at prisma/dev.db (created automatically)
 *   postgresql://...         -> PostgreSQL
 *   mysql://...              -> MySQL
 *   mongodb://...            -> MongoDB (collections are created lazily)
 *
 * Run automatically on `npm run dev` / `npm start`, or manually: `npm run setup`
 */

const { execSync } = require('child_process');
const path = require('path');

const SQLITE_URL = 'file:./dev.db';
const url = (process.env.DATABASE_URL || SQLITE_URL).trim();

function detectProvider(u) {
  if (/^postgres(ql)?:\/\//.test(u)) return 'postgresql';
  if (/^mysql:\/\//.test(u)) return 'mysql';
  if (/^mongodb(\+srv)?:\/\//.test(u)) return 'mongodb';
  return 'sqlite';
}

const provider = detectProvider(url);
const defaultSchemaPath = path.join(__dirname, '..', 'prisma', 'schema.prisma');
const schemaPath = provider === 'sqlite' ? defaultSchemaPath : path.join(__dirname, '..', 'prisma', 'schemas', `schema.${provider}.prisma`);

function run(cmd) {
  execSync(cmd, { stdio: 'inherit', env: { ...process.env, DATABASE_URL: url } });
}

if (process.env.VERCEL) {
  console.log('> Vercel detected: skipping automatic database sync.');
  console.log('> Run `npm run setup` locally with the same DATABASE_URL once to create the tables.');
  if (provider === 'sqlite') {
    console.log('> WARNING: SQLite does not persist on Vercel. Set DATABASE_URL to a hosted PostgreSQL/MySQL/MongoDB database.');
  }
  return;
}

console.log(`\n> Database setup: detected ${provider}`);

if (provider === 'sqlite' && !process.env.DATABASE_URL) {
  console.log('> Using SQLite at prisma/dev.db');
}

run(`npx prisma validate --schema "${schemaPath}"`);

if (provider === 'mongodb') {
  console.log('> MongoDB: skipping db push (collections are created automatically)');
} else {
  run(`npx prisma db push --skip-generate --schema "${schemaPath}"`);
}

run(`npx prisma generate --schema "${schemaPath}"`);
run(`npx prisma generate --schema "${defaultSchemaPath}"`);

console.log(`> Database ready (${provider})\n`);
