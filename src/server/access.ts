// The checks every server function makes before it reads or writes.
// Hiding a button in the page is only manners; these checks are the lock.
import 'server-only';
import { markSafeError, redirect } from '@solidjs/web';
import { and, eq } from 'drizzle-orm';
import { db } from './db';
import { boards, cards, columns, memberships, type Role } from './schema';
import { getSessionUser } from './session';

const RANK: Record<Role, number> = { viewer: 1, member: 2, owner: 3 };

export class Forbidden extends Error {
  constructor(message = "You don't have permission to do that.") {
    super(message);
    this.name = 'Forbidden';
    markSafeError(this); // a message for the user, not a server secret
  }
}

/** The signed-in user, or a redirect to the login page. */
export async function requireUser() {
  const user = await getSessionUser();
  if (!user) throw redirect('/login');
  return user;
}

/** The user's role in a workspace, if they are a member at all. */
export function roleIn(workspaceId: string, userId: string): Role | null {
  const row = db
    .select({ role: memberships.role })
    .from(memberships)
    .where(and(eq(memberships.workspaceId, workspaceId), eq(memberships.userId, userId)))
    .get();
  return row?.role ?? null;
}

/** Signed in, a member of this workspace, and at least `min`. */
export async function requireWorkspaceRole(workspaceId: string, min: Role) {
  const user = await requireUser();
  const role = roleIn(workspaceId, user.id);
  // Not a member: answer as if it didn't exist, so ids can't be probed.
  if (!role) throw new Forbidden('Workspace not found.');
  if (RANK[role] < RANK[min]) throw new Forbidden();
  return { user, role };
}

/** The same check, starting from a board. */
export async function requireBoardRole(boardId: string, min: Role) {
  const board = db.select().from(boards).where(eq(boards.id, boardId)).get();
  if (!board) throw new Forbidden('Board not found.');
  const access = await requireWorkspaceRole(board.workspaceId, min);
  return { ...access, board };
}

export async function requireColumnRole(columnId: string, min: Role) {
  const column = db.select().from(columns).where(eq(columns.id, columnId)).get();
  if (!column) throw new Forbidden('Column not found.');
  return { ...(await requireBoardRole(column.boardId, min)), column };
}

export async function requireCardRole(cardId: string, min: Role) {
  const card = db.select().from(cards).where(eq(cards.id, cardId)).get();
  if (!card) throw new Forbidden('Card not found.');
  return { ...(await requireBoardRole(card.boardId, min)), card };
}

export function canEdit(role: Role) {
  return RANK[role] >= RANK.member;
}
