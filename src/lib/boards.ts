// The board: a live feed of everything on it, and every change you can make.
// Each write checks your role first, then tells the board's watchers.
import { formAction, liveQuery, query } from '@solidjs/router';
import { and, asc, desc, eq, gt } from 'drizzle-orm';
import { db } from '../server/db';
import { newId } from '../server/crypto';
import {
  Forbidden,
  requireBoardRole,
  requireCardRole,
  requireColumnRole,
  roleIn,
} from '../server/access';
import { loadBoard } from '../server/board-data';
import { boardChanged, watchBoard } from '../server/events';
import { cardLabels, cards, columns, comments, labels, users } from '../server/schema';
import { between } from './position';
import {
  CardTitle,
  Color,
  ColumnName,
  CommentBody,
  Description,
  DueDate,
  LabelName,
  WipLimit,
  check,
  field,
} from './rules';

// ---- reading ----

/**
 * The board, live. It yields the current board now, then again every time
 * anyone changes it. The router keeps one connection per board and
 * reconnects by itself if the network drops.
 */
export const getBoard = liveQuery(async function* (boardId: string) {
  'use server';
  const { role } = await requireBoardRole(boardId, 'viewer');
  yield loadBoard(boardId, role);
  for await (const _ of watchBoard(boardId)) {
    // Check again on every change: you may have been removed meanwhile.
    const now = await requireBoardRole(boardId, 'viewer');
    yield loadBoard(boardId, now.role);
  }
}, 'board');

export const getCard = query(async (cardId: string) => {
  'use server';
  const { card } = await requireCardRole(cardId, 'viewer');
  const thread = db
    .select({
      id: comments.id,
      body: comments.body,
      createdAt: comments.createdAt,
      author: users.name,
    })
    .from(comments)
    .innerJoin(users, eq(users.id, comments.userId))
    .where(eq(comments.cardId, cardId))
    .orderBy(asc(comments.createdAt))
    .all();
  return {
    ...card,
    createdAt: card.createdAt.getTime(),
    updatedAt: card.updatedAt.getTime(),
    comments: thread.map((c) => ({ ...c, createdAt: c.createdAt.getTime() })),
  };
}, 'card');

// ---- cards ----

function lastCardPosition(columnId: string) {
  return (
    db
      .select({ position: cards.position })
      .from(cards)
      .where(eq(cards.columnId, columnId))
      .orderBy(desc(cards.position))
      .limit(1)
      .get()?.position ?? null
  );
}

export const createCard = formAction(async (columnId: string, form: FormData) => {
  'use server';
  const { board } = await requireColumnRole(columnId, 'member');
  const title = check(CardTitle, field(form, 'title'));
  db.insert(cards)
    .values({
      id: newId(),
      boardId: board.id,
      columnId,
      title,
      position: between(lastCardPosition(columnId), null),
    })
    .run();
  boardChanged(board.id);
});

export type SaveResult = { ok: true } | { ok: false; error: string };

export const updateCard = formAction(
  async (cardId: string, form: FormData): Promise<SaveResult> => {
    'use server';
    const { board, card } = await requireCardRole(cardId, 'member');
    // Did someone else save this card after you opened it?
    const seen = Number(field(form, 'seen'));
    if (card.updatedAt.getTime() > seen) {
      return {
        ok: false,
        error: 'Someone else changed this card while you were editing. Check their version, then save again.',
      };
    }
    const assigneeId = field(form, 'assigneeId') || null;
    if (assigneeId && !roleIn(board.workspaceId, assigneeId)) {
      throw new Forbidden('That person is not in this workspace.');
    }
    const dueDate = check(DueDate, field(form, 'dueDate'));
    db.update(cards)
      .set({
        title: check(CardTitle, field(form, 'title')),
        description: check(Description, field(form, 'description')),
        assigneeId,
        dueDate: dueDate || null,
        updatedAt: new Date(),
      })
      .where(eq(cards.id, cardId))
      .run();
    boardChanged(board.id);
    return { ok: true };
  },
);

export const deleteCard = formAction(async (cardId: string) => {
  'use server';
  const { board } = await requireCardRole(cardId, 'member');
  db.delete(cards).where(eq(cards.id, cardId)).run();
  boardChanged(board.id);
});

/**
 * Move a card into `columnId`, between two neighbours (null = the end).
 * The server works out the new position from the neighbours' real
 * positions, so two people moving cards at once can't corrupt the order.
 */
export async function moveCard(
  cardId: string,
  columnId: string,
  afterId: string | null,
  beforeId: string | null,
) {
  'use server';
  const { board } = await requireCardRole(cardId, 'member');
  const column = db.select().from(columns).where(eq(columns.id, columnId)).get();
  if (!column || column.boardId !== board.id) throw new Forbidden('Column not found.');
  const positionOf = (id: string | null) =>
    id
      ? (db
          .select({ position: cards.position })
          .from(cards)
          .where(and(eq(cards.id, id), eq(cards.columnId, columnId)))
          .get()?.position ?? null)
      : null;
  let lo = positionOf(afterId);
  let hi = positionOf(beforeId);
  // A neighbour moved meanwhile? Fall back to the real neighbours.
  if (afterId && lo === null) lo = lastCardPosition(columnId);
  if (lo !== null && hi !== null && lo >= hi) {
    hi =
      db
        .select({ position: cards.position })
        .from(cards)
        .where(and(eq(cards.columnId, columnId), gt(cards.position, lo)))
        .orderBy(asc(cards.position))
        .limit(1)
        .get()?.position ?? null;
  }
  db.update(cards)
    .set({ columnId, position: between(lo, hi), updatedAt: new Date() })
    .where(eq(cards.id, cardId))
    .run();
  boardChanged(board.id);
}

// ---- labels ----

export const toggleLabel = formAction(async (cardId: string, labelId: string) => {
  'use server';
  const { board } = await requireCardRole(cardId, 'member');
  const label = db.select().from(labels).where(eq(labels.id, labelId)).get();
  if (!label || label.boardId !== board.id) throw new Forbidden('Label not found.');
  const where = and(eq(cardLabels.cardId, cardId), eq(cardLabels.labelId, labelId));
  if (db.select().from(cardLabels).where(where).get()) {
    db.delete(cardLabels).where(where).run();
  } else {
    db.insert(cardLabels).values({ cardId, labelId }).run();
  }
  boardChanged(board.id);
});

export const createLabel = formAction(async (boardId: string, form: FormData) => {
  'use server';
  await requireBoardRole(boardId, 'member');
  const name = check(LabelName, field(form, 'name'));
  const color = check(Color, field(form, 'color'));
  const exists = db
    .select()
    .from(labels)
    .where(and(eq(labels.boardId, boardId), eq(labels.name, name)))
    .get();
  if (exists) return { error: `There is already a label called "${name}".` };
  db.insert(labels).values({ id: newId(), boardId, name, color }).run();
  boardChanged(boardId);
});

// ---- comments ----

export const addComment = formAction(async (cardId: string, form: FormData) => {
  'use server';
  const { user, board } = await requireCardRole(cardId, 'member');
  const body = check(CommentBody, field(form, 'body'));
  db.insert(comments).values({ id: newId(), cardId, userId: user.id, body }).run();
  boardChanged(board.id);
});

// ---- columns ----

function lastColumnPosition(boardId: string) {
  return (
    db
      .select({ position: columns.position })
      .from(columns)
      .where(eq(columns.boardId, boardId))
      .orderBy(desc(columns.position))
      .limit(1)
      .get()?.position ?? null
  );
}

export const createColumn = formAction(async (boardId: string, form: FormData) => {
  'use server';
  await requireBoardRole(boardId, 'member');
  db.insert(columns)
    .values({
      id: newId(),
      boardId,
      name: check(ColumnName, field(form, 'name')),
      color: check(Color, field(form, 'color') || '#64748B'),
      position: between(lastColumnPosition(boardId), null),
    })
    .run();
  boardChanged(boardId);
});

export const updateColumn = formAction(async (columnId: string, form: FormData) => {
  'use server';
  const { board } = await requireColumnRole(columnId, 'member');
  const wip = check(WipLimit, field(form, 'wipLimit'));
  db.update(columns)
    .set({
      name: check(ColumnName, field(form, 'name')),
      color: check(Color, field(form, 'color')),
      isDone: field(form, 'isDone') === 'on',
      wipLimit: wip === '' ? null : wip,
    })
    .where(eq(columns.id, columnId))
    .run();
  boardChanged(board.id);
});

/** Move a column between two others (null = the end), like moveCard. */
export async function moveColumn(columnId: string, afterId: string | null, beforeId: string | null) {
  'use server';
  const { board } = await requireColumnRole(columnId, 'member');
  const positionOf = (id: string | null) =>
    id
      ? (db
          .select({ position: columns.position })
          .from(columns)
          .where(and(eq(columns.id, id), eq(columns.boardId, board.id)))
          .get()?.position ?? null)
      : null;
  let lo = positionOf(afterId);
  let hi = positionOf(beforeId);
  // Neighbours out of date (someone else moved them)? Go to the end.
  if (lo !== null && hi !== null && lo >= hi) {
    lo = lastColumnPosition(board.id);
    hi = null;
  }
  db.update(columns)
    .set({ position: between(lo, hi) })
    .where(eq(columns.id, columnId))
    .run();
  boardChanged(board.id);
}

/**
 * Delete a column. Its cards are never deleted silently: they move to the
 * end of the column you pick (`moveTo`).
 */
export const deleteColumn = formAction(async (columnId: string, form: FormData) => {
  'use server';
  const { board } = await requireColumnRole(columnId, 'member');
  const inColumn = db
    .select({ id: cards.id })
    .from(cards)
    .where(eq(cards.columnId, columnId))
    .orderBy(asc(cards.position))
    .all();
  const moveTo = field(form, 'moveTo');
  if (inColumn.length > 0) {
    const target = db.select().from(columns).where(eq(columns.id, moveTo)).get();
    if (!target || target.boardId !== board.id || target.id === columnId) {
      return { error: 'Pick a column for its cards first.' };
    }
    db.transaction((tx) => {
      let position = lastCardPosition(target.id);
      for (const card of inColumn) {
        position = between(position, null);
        tx.update(cards).set({ columnId: target.id, position }).where(eq(cards.id, card.id)).run();
      }
      tx.delete(columns).where(eq(columns.id, columnId)).run();
    });
  } else {
    db.delete(columns).where(eq(columns.id, columnId)).run();
  }
  boardChanged(board.id);
});
