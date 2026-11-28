import 'server-only';
import { count, eq, inArray } from 'drizzle-orm';
import { db } from './db';
import {
  boards,
  cardLabels,
  cards,
  columns,
  comments,
  labels,
  memberships,
  users,
  workspaces,
  type Role,
} from './schema';

/**
 * Everything the board page shows, in a fixed number of queries no matter
 * how many cards there are (one per table, never one per card).
 */
export function loadBoard(boardId: string, role: Role) {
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
      assigneeId: cards.assigneeId,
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
  const commentCounts = ids.length
    ? db
        .select({ cardId: comments.cardId, n: count() })
        .from(comments)
        .where(inArray(comments.cardId, ids))
        .groupBy(comments.cardId)
        .all()
    : [];

  const labelsOf = new Map<string, string[]>();
  for (const link of labelLinks) {
    labelsOf.set(link.cardId, [...(labelsOf.get(link.cardId) ?? []), link.labelId]);
  }
  const commentsOf = new Map(commentCounts.map((c) => [c.cardId, c.n]));

  return {
    board,
    role,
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
      comments: commentsOf.get(c.id) ?? 0,
    })),
    labels: db
      .select({ id: labels.id, name: labels.name, color: labels.color })
      .from(labels)
      .where(eq(labels.boardId, boardId))
      .orderBy(labels.name)
      .all(),
    members: db
      .select({ id: users.id, name: users.name, role: memberships.role })
      .from(memberships)
      .innerJoin(users, eq(users.id, memberships.userId))
      .where(eq(memberships.workspaceId, board.workspaceId))
      .orderBy(users.name)
      .all(),
  };
}

export type BoardData = ReturnType<typeof loadBoard>;
export type CardSummary = BoardData['cards'][number];
export type ColumnData = BoardData['columns'][number];
