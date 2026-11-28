# Shipboard

A team task board, built step by step in the video series *Shipboard: a real full-stack app in Solid 2*.

- **Workspaces** with invite links and roles: owner, member, viewer.
- **Boards with your own stages:** start from a template (Simple, Software, Hiring, Blank), then add, rename, recolour, reorder and delete columns. A column can be marked **done** (its cards are never overdue) and can have a **work-in-progress limit** (it turns red when it's over).
- **Cards** with an assignee, a due date, labels and comments. Drag them between columns.
- **Live:** when a teammate changes the board, you see it without reloading.
- **Search and filters** (my cards, overdue, by label), kept in the URL.

Built with Solid 2 in start mode (`@solidjs/vite-plugin`), `@solidjs/router`, SQLite + Drizzle, and Node's built-in Argon2. It is **not** SolidStart: SolidStart doesn't support Solid 2.

## Run it

Needs Node 24.

```bash
npm install
cp .env.example .env        # then put a secret in SESSION_SECRET:
openssl rand -base64 32
npm run seed                # optional: demo data, log in as asha@example.com / shipboard-demo
npm run dev                 # http://localhost:3000
```

| Command | What it does |
|---|---|
| `npm run dev` | Development server with hot reload |
| `npm test` | Unit and access-rule tests (Vitest) |
| `npm run typecheck` | TypeScript |
| `npm run build` then `npm start` | Production build, then run it |
| `npm run db:generate` | A new migration after you change `src/server/schema.ts` |
| `npm run backup` | A safe copy of the live database |

## Where things are

```
src/routes/            pages (file name = URL): login, signup, workspaces/, boards/[id], invite/[token]
src/components/board/  the board: columns, cards, drag and drop, the card and column dialogs
src/lib/               server functions the pages call ('use server'), shared rules, positions
src/server/            server-only: database, schema, sessions, passwords, access checks, live updates
drizzle/               database migrations (applied when the server starts)
deploy/                Docker Compose + Caddy for a VPS
```

## Deploy (Docker on a VPS)

Point your domain's A record at the server, then:

```bash
cd deploy
cp .env.example .env      # set DOMAIN and SESSION_SECRET
docker compose up -d --build
```

Caddy gets the HTTPS certificate by itself. The database lives in the `shipboard-data` volume. To back it up while the app runs:

```bash
docker compose exec app node scripts/backup.mjs     # -> /data/backups/, keeps the newest 14
```

Run it from cron for daily backups, and copy the backups off the server.
