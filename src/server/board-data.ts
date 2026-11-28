import 'server-only';
import { eq, inArray } from 'drizzle-orm';
import { db } from './db';
import { boards, cardLabels, cards, columns, labels, workspaces } from './schema';

/**
 * Everything the board page shows, in a fixed number of queries no matter
 * how many cards there are (one per table, never one per card).
 */
export function loadBoard(boardId: string) {
  const board = db
    .select({
      id: boards.id,
      name: boards.name,
      workspaceId: boards.workspaceId,
      workspaceName: workspaces.name,
    })
    .from(boards)
    .innerJoin(workspaces, eq(workspaces.id, boards.workspaceId))
    .where(eq(boards.id, boardId))
    .get()!;

  const columnRows = db.select().from(columns).where(eq(columns.boardId, boardId)).all();
  const cardRows = db
    .select({
      id: cards.id,
      columnId: cards.columnId,
      title: cards.title,
      dueDate: cards.dueDate,
      position: cards.position,
      updatedAt: cards.updatedAt,
    })
    .from(cards)
    .where(eq(cards.boardId, boardId))
    .all();

  const ids = cardRows.map((c) => c.id);
  const labelLinks = ids.length
    ? db.select().from(cardLabels).where(inArray(cardLabels.cardId, ids)).all()
    : [];
  const labelsOf = new Map<string, string[]>();
  for (const link of labelLinks) {
    labelsOf.set(link.cardId, [...(labelsOf.get(link.cardId) ?? []), link.labelId]);
  }

  return {
    board,
    columns: columnRows.map((c) => ({
      id: c.id,
      name: c.name,
      color: c.color,
      position: c.position,
      isDone: c.isDone,
      wipLimit: c.wipLimit,
    })),
    cards: cardRows.map((c) => ({
      ...c,
      updatedAt: c.updatedAt.getTime(),
      labelIds: labelsOf.get(c.id) ?? [],
    })),
    labels: db
      .select({ id: labels.id, name: labels.name, color: labels.color })
      .from(labels)
      .where(eq(labels.boardId, boardId))
      .orderBy(labels.name)
      .all(),
  };
}

export type BoardData = ReturnType<typeof loadBoard>;
export type CardSummary = BoardData['cards'][number];
export type ColumnData = BoardData['columns'][number];
