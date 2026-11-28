// Workspaces and their boards.
import { query } from '@solidjs/router';
import { markSafeError } from '@solidjs/web';
import { eq } from 'drizzle-orm';
import { db } from '../server/db';
import { boards, workspaces } from '../server/schema';

export const getWorkspaces = query(async () => {
  'use server';
  return db
    .select({ id: workspaces.id, name: workspaces.name })
    .from(workspaces)
    .orderBy(workspaces.name)
    .all();
}, 'workspaces');

export const getWorkspace = query(async (workspaceId: string) => {
  'use server';
  const workspace = db.select().from(workspaces).where(eq(workspaces.id, workspaceId)).get();
  if (!workspace) throw markSafeError(new Error('Workspace not found.'));
  const boardList = db
    .select({ id: boards.id, name: boards.name })
    .from(boards)
    .where(eq(boards.workspaceId, workspaceId))
    .orderBy(boards.createdAt)
    .all();
  return { workspace, boards: boardList };
}, 'workspace');
