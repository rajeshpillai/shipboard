// The checks every server function makes before it reads or writes.
// For now the rule is simple: you must be logged in, and the thing must
// exist. (Teams and roles come later.)
import 'server-only';
import { markSafeError, redirect } from '@solidjs/web';
import { eq } from 'drizzle-orm';
import { db } from './db';
import { boards, cards, columns } from './schema';
import { getSessionUser } from './session';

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

export async function requireBoard(boardId: string) {
  const user = await requireUser();
  const board = db.select().from(boards).where(eq(boards.id, boardId)).get();
  if (!board) throw new Forbidden('Board not found.');
  return { user, board };
}

export async function requireColumn(columnId: string) {
  const column = db.select().from(columns).where(eq(columns.id, columnId)).get();
  if (!column) throw new Forbidden('Column not found.');
  return { ...(await requireBoard(column.boardId)), column };
}

export async function requireCard(cardId: string) {
  const card = db.select().from(cards).where(eq(cards.id, cardId)).get();
  if (!card) throw new Forbidden('Card not found.');
  return { ...(await requireBoard(card.boardId)), card };
}
