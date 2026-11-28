// The checks every server function makes before it writes.
// For now there is one rule: the thing must exist (and a column or card
// must belong to the board you're on). Who may do it comes later.
import 'server-only';
import { markSafeError } from '@solidjs/web';
import { eq } from 'drizzle-orm';
import { db } from './db';
import { boards, cards, columns } from './schema';

export class Forbidden extends Error {
  constructor(message = "You can't do that.") {
    super(message);
    this.name = 'Forbidden';
    markSafeError(this); // a message for the user, not a server secret
  }
}

export async function requireBoard(boardId: string) {
  const board = db.select().from(boards).where(eq(boards.id, boardId)).get();
  if (!board) throw new Forbidden('Board not found.');
  return { board };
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
