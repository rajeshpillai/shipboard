// The board, and every change you can make to it.
// Each one checks that you're logged in and that the thing exists.
import { formAction, query } from '@solidjs/router';
import { and, asc, desc, eq } from 'drizzle-orm';
import { db } from '../server/db';
import { newId } from '../server/crypto';
import { Forbidden, requireBoard, requireCard, requireColumn } from '../server/access';
import { loadBoard } from '../server/board-data';
import { cardLabels, cards, columns, labels } from '../server/schema';
import { between } from './position';
import {
  CardTitle,
  Color,
  ColumnName,
  Description,
  DueDate,
  LabelName,
  WipLimit,
  check,
  field,
} from './rules';

// ---- reading ----

export const getBoard = query(async (boardId: string) => {
  'use server';
  await requireBoard(boardId);
  return loadBoard(boardId);
}, 'board');

export const getCard = query(async (cardId: string) => {
  'use server';
  const { card } = await requireCard(cardId);
  return {
    ...card,
    createdAt: card.createdAt.getTime(),
    updatedAt: card.updatedAt.getTime(),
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
  const { board } = await requireColumn(columnId);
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
});

export type SaveResult = { ok: true } | { ok: false; error: string };

export const updateCard = formAction(
  async (cardId: string, form: FormData): Promise<SaveResult> => {
    'use server';
    await requireCard(cardId);
    const dueDate = check(DueDate, field(form, 'dueDate'));
    db.update(cards)
      .set({
        title: check(CardTitle, field(form, 'title')),
        description: check(Description, field(form, 'description')),
        dueDate: dueDate || null,
        updatedAt: new Date(),
      })
      .where(eq(cards.id, cardId))
      .run();
    return { ok: true };
  },
);

export const deleteCard = formAction(async (cardId: string) => {
  'use server';
  await requireCard(cardId);
  db.delete(cards).where(eq(cards.id, cardId)).run();
});

// ---- labels ----

export const toggleLabel = formAction(async (cardId: string, labelId: string) => {
  'use server';
  const { board } = await requireCard(cardId);
  const label = db.select().from(labels).where(eq(labels.id, labelId)).get();
  if (!label || label.boardId !== board.id) throw new Forbidden('Label not found.');
  const where = and(eq(cardLabels.cardId, cardId), eq(cardLabels.labelId, labelId));
  if (db.select().from(cardLabels).where(where).get()) {
    db.delete(cardLabels).where(where).run();
  } else {
    db.insert(cardLabels).values({ cardId, labelId }).run();
  }
});

export const createLabel = formAction(async (boardId: string, form: FormData) => {
  'use server';
  await requireBoard(boardId);
  const name = check(LabelName, field(form, 'name'));
  const color = check(Color, field(form, 'color'));
  const exists = db
    .select()
    .from(labels)
    .where(and(eq(labels.boardId, boardId), eq(labels.name, name)))
    .get();
  if (exists) return { error: `There is already a label called "${name}".` };
  db.insert(labels).values({ id: newId(), boardId, name, color }).run();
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
  await requireBoard(boardId);
  db.insert(columns)
    .values({
      id: newId(),
      boardId,
      name: check(ColumnName, field(form, 'name')),
      color: check(Color, field(form, 'color') || '#64748B'),
      position: between(lastColumnPosition(boardId), null),
    })
    .run();
});

export const updateColumn = formAction(async (columnId: string, form: FormData) => {
  'use server';
  await requireColumn(columnId);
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
});

/**
 * Delete a column. Its cards are never deleted silently: they move to the
 * end of the column you pick (`moveTo`).
 */
export const deleteColumn = formAction(async (columnId: string, form: FormData) => {
  'use server';
  const { board } = await requireColumn(columnId);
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
});
