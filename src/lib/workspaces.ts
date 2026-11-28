// Workspaces, the people in them, invite links, and creating boards.
import { formAction, query } from '@solidjs/router';
import { redirect } from '@solidjs/web';
import { and, count, desc, eq, gt, isNull } from 'drizzle-orm';
import { env } from 'virtual:solid-env/server';
import { db } from '../server/db';
import { newId, newToken, sha256 } from '../server/crypto';
import { Forbidden, requireUser, requireWorkspaceRole, roleIn } from '../server/access';
import {
  boards,
  columns,
  invites,
  labels,
  memberships,
  users,
  workspaces,
} from '../server/schema';
import { between } from './position';
import { BoardName, InviteRole, Role, Template, WorkspaceName, check, field } from './rules';
import { TEMPLATES, type ColumnSeed } from './templates';

const INVITE_DAYS = 7;
const STARTER_LABELS = [
  { name: 'Bug', color: '#DC2626' },
  { name: 'Feature', color: '#2563EB' },
  { name: 'Urgent', color: '#EA580C' },
];

export const getWorkspaces = query(async () => {
  'use server';
  const user = await requireUser();
  return db
    .select({ id: workspaces.id, name: workspaces.name, role: memberships.role })
    .from(memberships)
    .innerJoin(workspaces, eq(workspaces.id, memberships.workspaceId))
    .where(eq(memberships.userId, user.id))
    .orderBy(workspaces.name)
    .all();
}, 'workspaces');

export const createWorkspace = formAction(async (form: FormData) => {
  'use server';
  const user = await requireUser();
  const name = check(WorkspaceName, field(form, 'name'));
  const id = newId();
  db.transaction((tx) => {
    tx.insert(workspaces).values({ id, name }).run();
    tx.insert(memberships).values({ workspaceId: id, userId: user.id, role: 'owner' }).run();
  });
  throw redirect(`/workspaces/${id}`);
});

export const getWorkspace = query(async (workspaceId: string) => {
  'use server';
  const { user, role } = await requireWorkspaceRole(workspaceId, 'viewer');
  const workspace = db.select().from(workspaces).where(eq(workspaces.id, workspaceId)).get()!;
  const boardList = db
    .select({ id: boards.id, name: boards.name, template: boards.template })
    .from(boards)
    .where(eq(boards.workspaceId, workspaceId))
    .orderBy(boards.createdAt)
    .all();
  const members = db
    .select({ id: users.id, name: users.name, email: users.email, role: memberships.role })
    .from(memberships)
    .innerJoin(users, eq(users.id, memberships.userId))
    .where(eq(memberships.workspaceId, workspaceId))
    .orderBy(users.name)
    .all();
  // Only owners see the open invite links.
  const openInvites =
    role === 'owner'
      ? db
          .select({ id: invites.id, role: invites.role, expiresAt: invites.expiresAt })
          .from(invites)
          .where(
            and(
              eq(invites.workspaceId, workspaceId),
              isNull(invites.usedAt),
              gt(invites.expiresAt, new Date()),
            ),
          )
          .orderBy(desc(invites.expiresAt))
          .all()
      : [];
  return { workspace, role, me: user.id, boards: boardList, members, invites: openInvites };
}, 'workspace');

export const createBoard = formAction(async (workspaceId: string, form: FormData) => {
  'use server';
  await requireWorkspaceRole(workspaceId, 'member');
  const name = check(BoardName, field(form, 'name'));
  const template = check(Template, field(form, 'template') || 'simple');
  const id = newId();
  db.transaction((tx) => {
    tx.insert(boards).values({ id, workspaceId, name, template }).run();
    // Copy the template's columns into this board.
    let position: string | null = null;
    for (const seed of TEMPLATES[template].columns as ColumnSeed[]) {
      position = between(position, null);
      tx.insert(columns)
        .values({
          id: newId(),
          boardId: id,
          name: seed.name,
          color: seed.color,
          position,
          isDone: seed.isDone ?? false,
          wipLimit: seed.wipLimit ?? null,
        })
        .run();
    }
    for (const label of STARTER_LABELS) {
      tx.insert(labels).values({ id: newId(), boardId: id, ...label }).run();
    }
  });
  throw redirect(`/boards/${id}`);
});

export const deleteBoard = formAction(async (boardId: string) => {
  'use server';
  const board = db.select().from(boards).where(eq(boards.id, boardId)).get();
  if (!board) throw new Forbidden('Board not found.');
  await requireWorkspaceRole(board.workspaceId, 'owner');
  db.delete(boards).where(eq(boards.id, boardId)).run();
  throw redirect(`/workspaces/${board.workspaceId}`);
});

// ---- invites ----

export const createInvite = formAction(async (workspaceId: string, form: FormData) => {
  'use server';
  const { user } = await requireWorkspaceRole(workspaceId, 'owner');
  const role = check(InviteRole, field(form, 'role') || 'member');
  const token = newToken();
  db.insert(invites)
    .values({
      id: newId(),
      workspaceId,
      tokenHash: sha256(token), // the link is shown once; we keep only its hash
      role,
      createdBy: user.id,
      expiresAt: new Date(Date.now() + INVITE_DAYS * 24 * 60 * 60 * 1000),
    })
    .run();
  return { link: `${env.APP_URL}/invite/${token}` };
});

export const revokeInvite = formAction(async (workspaceId: string, inviteId: string) => {
  'use server';
  await requireWorkspaceRole(workspaceId, 'owner');
  db.delete(invites)
    .where(and(eq(invites.id, inviteId), eq(invites.workspaceId, workspaceId)))
    .run();
});

function findInvite(token: string) {
  return db
    .select({
      id: invites.id,
      role: invites.role,
      workspaceId: invites.workspaceId,
      workspaceName: workspaces.name,
    })
    .from(invites)
    .innerJoin(workspaces, eq(workspaces.id, invites.workspaceId))
    .where(
      and(
        eq(invites.tokenHash, sha256(token)),
        isNull(invites.usedAt),
        gt(invites.expiresAt, new Date()),
      ),
    )
    .get();
}

export const getInvite = query(async (token: string) => {
  'use server';
  const invite = findInvite(token);
  return invite ? { workspaceName: invite.workspaceName, role: invite.role } : null;
}, 'invite');

export const acceptInvite = formAction(async (token: string) => {
  'use server';
  const user = await requireUser();
  const invite = findInvite(token);
  if (!invite) throw new Forbidden('This invite link has expired or was already used.');
  db.transaction((tx) => {
    if (!roleIn(invite.workspaceId, user.id)) {
      tx.insert(memberships)
        .values({ workspaceId: invite.workspaceId, userId: user.id, role: invite.role })
        .run();
    }
    tx.update(invites)
      .set({ usedAt: new Date(), usedBy: user.id })
      .where(eq(invites.id, invite.id))
      .run();
  });
  throw redirect(`/workspaces/${invite.workspaceId}`);
});

// ---- members ----

function ownerCount(workspaceId: string) {
  return db
    .select({ n: count() })
    .from(memberships)
    .where(and(eq(memberships.workspaceId, workspaceId), eq(memberships.role, 'owner')))
    .get()!.n;
}

export const changeRole = formAction(
  async (workspaceId: string, userId: string, form: FormData) => {
    'use server';
    await requireWorkspaceRole(workspaceId, 'owner');
    const role = check(Role, field(form, 'role'));
    const current = roleIn(workspaceId, userId);
    if (!current) throw new Forbidden('That person is not in this workspace.');
    if (current === 'owner' && role !== 'owner' && ownerCount(workspaceId) === 1) {
      throw new Forbidden('A workspace needs at least one owner.');
    }
    db.update(memberships)
      .set({ role })
      .where(and(eq(memberships.workspaceId, workspaceId), eq(memberships.userId, userId)))
      .run();
  },
);

export const removeMember = formAction(async (workspaceId: string, userId: string) => {
  'use server';
  await requireWorkspaceRole(workspaceId, 'owner');
  if (roleIn(workspaceId, userId) === 'owner' && ownerCount(workspaceId) === 1) {
    throw new Forbidden('A workspace needs at least one owner.');
  }
  db.delete(memberships)
    .where(and(eq(memberships.workspaceId, workspaceId), eq(memberships.userId, userId)))
    .run();
});
