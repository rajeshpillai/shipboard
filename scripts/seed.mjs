// Demo data: four people, one workspace with one board.
//   npm run seed      (creates the database if needed; refuses to run twice)
// Everyone's password is "shipboard-demo". All names and data are made up.
import { argon2Sync, randomBytes } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';

const path = process.env.DATABASE_PATH ?? './data/shipboard.db';
mkdirSync(dirname(path), { recursive: true });
const sqlite = new Database(path);
sqlite.pragma('foreign_keys = ON');
migrate(drizzle(sqlite), { migrationsFolder: './drizzle' });

if (sqlite.prepare("select 1 from users where email = 'asha@example.com'").get()) {
  console.log('demo data is already there');
  process.exit(0);
}

const id = () => randomBytes(9).toString('base64url');
const dayOffset = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
// The same format as src/server/password.ts.
function hash(password) {
  const salt = randomBytes(16);
  const key = argon2Sync('argon2id', { message: password, nonce: salt, memory: 19456, passes: 2, parallelism: 1, tagLength: 32 });
  return ['argon2id', salt.toString('base64url'), key.toString('base64url')].join('$');
}
const passwordHash = hash('shipboard-demo');
const people = ['Asha', 'Bilal', 'Chen', 'Divya'].map((name) => ({ id: id(), name, email: `${name.toLowerCase()}@example.com` }));

const insert = {
  user: sqlite.prepare('insert into users (id, email, name, password_hash) values (?, ?, ?, ?)'),
  workspace: sqlite.prepare('insert into workspaces (id, name) values (?, ?)'),
  board: sqlite.prepare('insert into boards (id, workspace_id, name, template) values (?, ?, ?, ?)'),
  column: sqlite.prepare('insert into columns (id, board_id, name, color, position, is_done, wip_limit) values (?, ?, ?, ?, ?, ?, ?)'),
  card: sqlite.prepare('insert into cards (id, board_id, column_id, title, description, due_date, position) values (?, ?, ?, ?, ?, ?, ?)'),
  label: sqlite.prepare('insert into labels (id, board_id, name, color) values (?, ?, ?, ?)'),
  cardLabel: sqlite.prepare('insert into card_labels (card_id, label_id) values (?, ?)'),
};

sqlite.transaction(() => {
  for (const p of people) insert.user.run(p.id, p.email, p.name, passwordHash);
  const ws = id();
  insert.workspace.run(ws, 'Acme product team');

  const board = id();
  insert.board.run(board, ws, 'Website relaunch', 'software');
  const cols = {};
  const colSpec = [
    ['Backlog', '#64748B', 0, null],
    ['Doing', '#2563EB', 0, 3],
    ['Review', '#7C3AED', 0, 2],
    ['QA', '#EA580C', 0, null],
    ['Done', '#16A34A', 1, null],
  ];
  colSpec.forEach(([name, color, done, wip], i) => {
    cols[name] = id();
    insert.column.run(cols[name], board, name, color, 'ABCDE'[i], done, wip);
  });
  const labels = {};
  for (const [name, color] of [['Bug', '#DC2626'], ['Feature', '#2563EB'], ['Urgent', '#EA580C']]) {
    labels[name] = id();
    insert.label.run(labels[name], board, name, color);
  }
  const cards = [
    ['Backlog', 'Blog section', '', null, []],
    ['Backlog', 'Dark mode', 'Respect the system setting first.', null, ['Feature']],
    ['Doing', 'Hero section', 'Use the new photo from the shoot.', dayOffset(3), ['Feature']],
    ['Doing', 'Pricing page', 'Three plans, monthly and yearly.', dayOffset(-2), ['Feature', 'Urgent']],
    ['Review', 'Contact form', 'Send to the support inbox.', dayOffset(1), []],
    ['QA', 'Fix footer links', 'Two links point at the old site.', dayOffset(-1), ['Bug']],
    ['Done', 'New logo', '', dayOffset(-5), []],
  ];
  let n = 0;
  for (const [col, title, description, due, cardLabels] of cards) {
    const cardId = id();
    insert.card.run(cardId, board, cols[col], title, description, due, `V${n++}`);
    for (const l of cardLabels) insert.cardLabel.run(cardId, labels[l]);
  }
})();

console.log('demo data added: log in as asha@example.com / shipboard-demo');
