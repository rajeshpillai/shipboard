// Accounts: sign up, log in, log out, and "who am I?".
// Each function runs on the server ('use server'); the page calls it like a
// normal function, and the compiler turns that call into a request.
import { formAction, query } from '@solidjs/router';
import { redirect } from '@solidjs/web';
import * as v from 'valibot';
import { eq } from 'drizzle-orm';
import { db } from '../server/db';
import { newId } from '../server/crypto';
import { hashPassword, verifyPassword } from '../server/password';
import { endSession, getSessionUser, startSession } from '../server/session';
import { clearFailures, recordFailure, tooManyFailures } from '../server/limiter';
import { users } from '../server/schema';
import { Login, Signup, field } from './rules';

export type FormResult = { error: string } | undefined;

export const getMe = query(async () => {
  'use server';
  return getSessionUser();
}, 'me');

export const signup = formAction(async (form: FormData): Promise<FormResult> => {
  'use server';
  const parsed = v.safeParse(Signup, {
    name: field(form, 'name'),
    email: field(form, 'email'),
    password: field(form, 'password'),
  });
  if (!parsed.success) return { error: parsed.issues[0].message };
  const { name, email, password } = parsed.output;

  const taken = db.select({ id: users.id }).from(users).where(eq(users.email, email)).get();
  if (taken) return { error: 'That email already has an account. Log in instead.' };

  const id = newId();
  db.insert(users).values({ id, name, email, passwordHash: await hashPassword(password) }).run();
  await startSession(id);
  throw redirect(safeNext(field(form, 'next')));
});

// A real hash of a random password: when the email is unknown we still spend
// the same time checking, so response time doesn't reveal who has an account.
let decoy: Promise<string> | undefined;

export const login = formAction(async (form: FormData): Promise<FormResult> => {
  'use server';
  const parsed = v.safeParse(Login, {
    email: field(form, 'email'),
    password: field(form, 'password'),
  });
  if (!parsed.success) return { error: parsed.issues[0].message };
  const { email, password } = parsed.output;

  if (tooManyFailures(email)) {
    return { error: 'Too many tries. Wait 15 minutes, then try again.' };
  }
  const user = db.select().from(users).where(eq(users.email, email)).get();
  decoy ??= hashPassword(crypto.randomUUID());
  const ok = await verifyPassword(password, user?.passwordHash ?? (await decoy));
  if (!user || !ok) {
    recordFailure(email);
    return { error: 'Wrong email or password.' };
  }
  clearFailures(email);
  await startSession(user.id);
  throw redirect(safeNext(field(form, 'next')));
});

export const logout = formAction(async () => {
  'use server';
  await endSession();
  throw redirect('/login');
});

/** Only go back to a page on this site (never "https://evil.example"). */
function safeNext(next: string) {
  return next.startsWith('/') && !next.startsWith('//') ? next : '/workspaces';
}
