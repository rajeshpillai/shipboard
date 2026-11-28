// GET /api/health: for Docker's health check and uptime monitors.
// It asks the database a trivial question, so "ok" means the app AND its
// data are reachable.
import type { APIHandler } from 'filesystem-routing/api';
import { sql } from 'drizzle-orm';
import { db } from '../../server/db';

export const GET: APIHandler = () => {
  try {
    db.run(sql`select 1`);
    return Response.json({ ok: true });
  } catch {
    return Response.json({ ok: false }, { status: 503 });
  }
};
