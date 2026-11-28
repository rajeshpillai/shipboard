// Workspaces and their boards.
import { formAction, query } from '@solidjs/router';
import { redirect } from '@solidjs/web';
import { eq } from 'drizzle-orm';
import { db } from '../server/db';
import { newId } from '../server/crypto';
import { Forbidden, requireUser } from '../server/access';
import { boards, columns, labels, workspaces } from '../server/schema';
import { between } from './position';
import { BoardName, Template, check, field } from './rules';
import { TEMPLATES, type ColumnSeed } from './templates';

const STARTER_LABELS = [
  { name: 'Bug', color: '#DC2626' },
  { name: 'Feature', color: '#2563EB' },
  { name: 'Urgent', color: '#EA580C' },
];

export const getWorkspaces = query(async () => {
  'use server';
  await requireUser();
  return db
    .select({ id: workspaces.id, name: workspaces.name })
    .from(workspaces)
    .orderBy(workspaces.name)
    .all();
}, 'workspaces');

export const getWorkspace = query(async (workspaceId: string) => {
  'use server';
  await requireUser();
  const workspace = db.select().from(workspaces).where(eq(workspaces.id, workspaceId)).get();
  if (!workspace) throw new Forbidden('Workspace not found.');
  const boardList = db
    .select({ id: boards.id, name: boards.name, template: boards.template })
    .from(boards)
    .where(eq(boards.workspaceId, workspaceId))
    .orderBy(boards.createdAt)
    .all();
  return { workspace, boards: boardList };
}, 'workspace');

export const createBoard = formAction(async (workspaceId: string, form: FormData) => {
  'use server';
  await requireUser();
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
