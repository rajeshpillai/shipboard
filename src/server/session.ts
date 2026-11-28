// Sessions that live in the database. The cookie holds only a random token
// (signed, HttpOnly). The sessions table holds the token's SHA-256 and who it
// belongs to, so logging out really ends the session on the server, and a
// stolen copy of the database contains no usable tokens.
import 'server-only';
import { getRequestEvent } from '@solidjs/web';
import type { RequestEvent, ResponseStub } from '@solidjs/web';
import { createCookie } from '@remix-run/cookie';
import { and, eq, gt } from 'drizzle-orm';
import { env } from 'virtual:solid-env/server';
import { db } from './db';
import { newToken, sha256 } from './crypto';
import { sessions, users } from './schema';

const MAX_AGE = 60 * 60 * 24 * 14; // 14 days, in seconds

const secrets = (env.SESSION_SECRET ?? '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
if (secrets.length === 0) {
  throw new Error('SESSION_SECRET is not set: generate one with `openssl rand -base64 32`');
}

const cookie = createCookie('session', {
  secrets,
  httpOnly: true, // JavaScript in the page can't read it
  secure: true, // only sent over HTTPS (browsers allow localhost)
  sameSite: 'Lax', // not sent on cross-site POSTs
  maxAge: MAX_AGE,
});

function event(): RequestEvent & { response: ResponseStub } {
  const e = getRequestEvent();
  if (!e) throw new Error('session: call this inside a request');
  return e as RequestEvent & { response: ResponseStub };
}

async function readToken(): Promise<string | null> {
  const value = await cookie.parse(event().request.headers.get('cookie'));
  return typeof value === 'string' && value ? value : null;
}

export type SessionUser = { id: string; name: string; email: string };

/** Who sent this request, or null. */
export async function getSessionUser(): Promise<SessionUser | null> {
  const token = await readToken();
  if (!token) return null;
  const row = db
    .select({ id: users.id, name: users.name, email: users.email })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.id, sha256(token)), gt(sessions.expiresAt, new Date())))
    .get();
  return row ?? null;
}

/** Log this user in: a new session row and a cookie on the response. */
export async function startSession(userId: string) {
  const token = newToken();
  db.insert(sessions)
    .values({
      id: sha256(token),
      userId,
      expiresAt: new Date(Date.now() + MAX_AGE * 1000),
    })
    .run();
  event().response.headers.append('set-cookie', await cookie.serialize(token));
}

/** Log out: delete the session row and expire the cookie. */
export async function endSession() {
  const token = await readToken();
  if (token) db.delete(sessions).where(eq(sessions.id, sha256(token))).run();
  event().response.headers.append(
    'set-cookie',
    await cookie.serialize('', { maxAge: 0 }),
  );
}
