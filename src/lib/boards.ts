// Reading a board. 'use server' means this runs on the server: the page
// calls it like a normal function, and in the browser that call becomes a
// request. query() remembers the answer and shares it with everyone asking.
import { query } from '@solidjs/router';
import { markSafeError } from '@solidjs/web';
import { eq } from 'drizzle-orm';
import { db } from '../server/db';
import { loadBoard } from '../server/board-data';
import { boards } from '../server/schema';

export const getBoard = query(async (boardId: string) => {
  'use server';
  const exists = db.select({ id: boards.id }).from(boards).where(eq(boards.id, boardId)).get();
  if (!exists) throw markSafeError(new Error('Board not found.'));
  return loadBoard(boardId);
}, 'board');
