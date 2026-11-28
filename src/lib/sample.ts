// A board written by hand, so we can build the page before there is a
// database. It has exactly the shape the database will give us later.
import { httpStatus, markSafeError } from '@solidjs/web';
const day = (offset: number) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);

export const sampleBoard = {
  board: {
    id: 'website',
    name: 'Website relaunch',
    workspaceId: 'acme',
    workspaceName: 'Acme product team',
  },
  columns: [
    { id: 'backlog', name: 'Backlog', color: '#64748B', position: 'A', isDone: false, wipLimit: null },
    { id: 'doing', name: 'Doing', color: '#2563EB', position: 'B', isDone: false, wipLimit: 3 },
    { id: 'review', name: 'Review', color: '#7C3AED', position: 'C', isDone: false, wipLimit: 2 },
    { id: 'qa', name: 'QA', color: '#EA580C', position: 'D', isDone: false, wipLimit: null },
    { id: 'done', name: 'Done', color: '#16A34A', position: 'E', isDone: true, wipLimit: null },
  ] as { id: string; name: string; color: string; position: string; isDone: boolean; wipLimit: number | null }[],
  cards: [
    { id: 'c1', columnId: 'backlog', title: 'Blog section', dueDate: null, position: 'V0', labelIds: [] },
    { id: 'c2', columnId: 'backlog', title: 'Dark mode', dueDate: null, position: 'V1', labelIds: ['feature'] },
    { id: 'c3', columnId: 'doing', title: 'Hero section', dueDate: day(3), position: 'V2', labelIds: ['feature'] },
    { id: 'c4', columnId: 'doing', title: 'Pricing page', dueDate: day(-2), position: 'V3', labelIds: ['feature', 'urgent'] },
    { id: 'c5', columnId: 'review', title: 'Contact form', dueDate: day(1), position: 'V4', labelIds: [] },
    { id: 'c6', columnId: 'qa', title: 'Fix footer links', dueDate: day(-1), position: 'V5', labelIds: ['bug'] },
    { id: 'c7', columnId: 'done', title: 'New logo', dueDate: day(-5), position: 'V6', labelIds: [] },
  ] as { id: string; columnId: string; title: string; dueDate: string | null; position: string; labelIds: string[] }[],
  labels: [
    { id: 'bug', name: 'Bug', color: '#DC2626' },
    { id: 'feature', name: 'Feature', color: '#2563EB' },
    { id: 'urgent', name: 'Urgent', color: '#EA580C' },
  ],
};

export type BoardData = typeof sampleBoard;

/** The board with this id. (Only one exists for now.) */
export function getSampleBoard(id: string): BoardData {
  if (id !== sampleBoard.board.id) {
    httpStatus(404); // tell the browser (and search engines): no such page
    // markSafeError: this message is for the user, so production may show it.
    throw markSafeError(new Error('Board not found.'));
  }
  return sampleBoard;
}
