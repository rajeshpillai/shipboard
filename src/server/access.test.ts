/**
 * The access rules, checked against a real request/response cycle and a
 * real (in-memory) database: "hiding the button" is not security, so we
 * test the server's checks directly.
 */
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { commitEventResponse, createRequestEvent } from '@solidjs/web';
import { provideRequestEvent } from '@solidjs/web/storage';

process.env.SESSION_SECRET = 'test-secret-that-is-at-least-32-characters-long';
process.env.DATABASE_PATH = ':memory:';

type Modules = {
  db: typeof import('./db');
  session: typeof import('./session');
  access: typeof import('./access');
  schema: typeof import('./schema');
};
let m: Modules;

beforeAll(async () => {
  vi.resetModules();
  m = {
    db: await import('./db'),
    session: await import('./session'),
    access: await import('./access'),
    schema: await import('./schema'),
  };
  const { db } = m.db;
  const { users, workspaces, memberships, boards } = m.schema;
  for (const [id, name] of [['u-asha', 'Asha'], ['u-bilal', 'Bilal'], ['u-chen', 'Chen'], ['u-divya', 'Divya']]) {
    db.insert(users).values({ id, name, email: `${name.toLowerCase()}@example.com`, passwordHash: 'x' }).run();
  }
  db.insert(workspaces).values({ id: 'w1', name: 'Acme' }).run();
  db.insert(memberships).values([
    { workspaceId: 'w1', userId: 'u-asha', role: 'owner' },
    { workspaceId: 'w1', userId: 'u-bilal', role: 'member' },
    { workspaceId: 'w1', userId: 'u-chen', role: 'viewer' },
  ]).run();
  db.insert(boards).values({ id: 'b1', workspaceId: 'w1', name: 'Website', template: 'simple' }).run();
});

/** Run `fn` inside one request, sending `cookie`; returns its result and the response. */
async function request<T>(cookie: string | null, fn: () => Promise<T>) {
  const headers = cookie ? { cookie } : undefined;
  const event = createRequestEvent(new Request('http://localhost/', { headers }));
  return provideRequestEvent(event, async () => {
    let result: T | undefined;
    let error: unknown;
    try {
      result = await fn();
    } catch (e) {
      error = e;
    }
    return { result, error, response: commitEventResponse(new Response('ok'), event) };
  });
}

/** Log a user in and return the cookie their browser would send next time. */
async function loginAs(userId: string) {
  const { response } = await request(null, () => m.session.startSession(userId));
  return response.headers.getSetCookie()[0].split(';')[0];
}

describe('sessions', () => {
  it('a login cookie is HttpOnly, Secure and SameSite=Lax', async () => {
    const { response } = await request(null, () => m.session.startSession('u-asha'));
    const cookie = response.headers.getSetCookie()[0];
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('Secure');
    expect(cookie).toContain('SameSite=Lax');
  });

  it('the cookie identifies the user; logging out ends it on the server', async () => {
    const cookie = await loginAs('u-asha');
    const before = await request(cookie, () => m.session.getSessionUser());
    expect(before.result?.name).toBe('Asha');
    await request(cookie, () => m.session.endSession());
    // The same cookie, replayed after logout, no longer works.
    const after = await request(cookie, () => m.session.getSessionUser());
    expect(after.result).toBeNull();
  });

  it('a forged cookie is ignored', async () => {
    const forged = await request('session=dGVzdA', () => m.session.getSessionUser());
    expect(forged.result).toBeNull();
  });
});

describe('roles', () => {
  it('a member may edit the board', async () => {
    const cookie = await loginAs('u-bilal');
    const { result, error } = await request(cookie, () => m.access.requireBoardRole('b1', 'member'));
    expect(error).toBeUndefined();
    expect(result?.role).toBe('member');
  });

  it('a viewer may read but not edit', async () => {
    const cookie = await loginAs('u-chen');
    const read = await request(cookie, () => m.access.requireBoardRole('b1', 'viewer'));
    expect(read.error).toBeUndefined();
    const write = await request(cookie, () => m.access.requireBoardRole('b1', 'member'));
    expect(write.error).toBeInstanceOf(m.access.Forbidden);
  });

  it('someone outside the workspace is told it does not exist', async () => {
    const cookie = await loginAs('u-divya');
    const { error } = await request(cookie, () => m.access.requireBoardRole('b1', 'viewer'));
    expect((error as Error).message).toBe('Workspace not found.');
  });

  it('only owners pass an owner check', async () => {
    const member = await request(await loginAs('u-bilal'), () => m.access.requireWorkspaceRole('w1', 'owner'));
    expect(member.error).toBeInstanceOf(m.access.Forbidden);
    const owner = await request(await loginAs('u-asha'), () => m.access.requireWorkspaceRole('w1', 'owner'));
    expect(owner.error).toBeUndefined();
  });

  it('nobody logged in is sent to the login page', async () => {
    const { error } = await request(null, () => m.access.requireUser());
    expect(error).toBeInstanceOf(Response);
    expect((error as Response).headers.get('location')).toBe('/login');
  });
});
