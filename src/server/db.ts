// The one place that opens the database. Server-only: importing this from
// code that could reach the browser fails the build.
import 'server-only';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { env } from 'virtual:solid-env/server';
import * as schema from './schema';

export function openDatabase(path: string) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const sqlite = new Database(path);
  sqlite.pragma('journal_mode = WAL'); // readers don't block the writer
  sqlite.pragma('foreign_keys = ON'); // SQLite leaves this off by default
  sqlite.pragma('busy_timeout = 5000');
  const db = drizzle(sqlite, { schema });
  migrate(db, { migrationsFolder: './drizzle' });
  return db;
}

export type DB = ReturnType<typeof openDatabase>;

export const db = openDatabase(env.DATABASE_PATH ?? './data/shipboard.db');
