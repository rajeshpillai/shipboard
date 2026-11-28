// Make a consistent copy of the live database, safe while the app runs.
// SQLite's online backup copies page by page and never sees a half-written
// transaction (copying the .db file with `cp` can).
//
//   node scripts/backup.mjs                 -> /data/backups/shipboard-<time>.db
//   node scripts/backup.mjs path/to/file.db
import { mkdirSync, readdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import Database from 'better-sqlite3';

const source = process.env.DATABASE_PATH ?? './data/shipboard.db';
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const dir = join(dirname(source), 'backups');
const target = process.argv[2] ?? join(dir, `shipboard-${stamp}.db`);
const KEEP = Number(process.env.BACKUPS_KEEP ?? 14);

mkdirSync(dirname(target), { recursive: true });
const db = new Database(source, { readonly: true, fileMustExist: true });
await db.backup(target);
db.close();

// Check the copy opens and is healthy before calling it a backup.
const copy = new Database(target, { readonly: true });
const ok = copy.pragma('integrity_check', { simple: true });
const cards = copy.prepare('select count(*) as n from cards').get().n;
copy.close();
if (ok !== 'ok') throw new Error(`backup failed its integrity check: ${ok}`);
console.log(`backup ok: ${target} (${cards} cards)`);

// Keep only the newest KEEP automatic backups.
if (!process.argv[2]) {
  const old = readdirSync(dir).filter((f) => /^shipboard-.*\.db$/.test(f)).sort().slice(0, -KEEP);
  for (const f of old) rmSync(join(dir, f));
}
