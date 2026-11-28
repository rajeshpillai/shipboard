// Board templates. A template is only a starting list: it's copied into the
// new board, so changing one board's columns never touches another board.
export type ColumnSeed = {
  name: string;
  color: string;
  isDone?: boolean;
  wipLimit?: number;
};

export const COLORS = [
  '#64748B', // slate
  '#2563EB', // blue
  '#7C3AED', // violet
  '#DB2777', // pink
  '#EA580C', // orange
  '#CA8A04', // amber
  '#16A34A', // green
  '#0891B2', // cyan
] as const;

export const TEMPLATES = {
  simple: {
    label: 'Simple',
    columns: [
      { name: 'Todo', color: '#64748B' },
      { name: 'Doing', color: '#2563EB' },
      { name: 'Done', color: '#16A34A', isDone: true },
    ],
  },
  software: {
    label: 'Software',
    columns: [
      { name: 'Backlog', color: '#64748B' },
      { name: 'Doing', color: '#2563EB', wipLimit: 3 },
      { name: 'Review', color: '#7C3AED', wipLimit: 2 },
      { name: 'QA', color: '#EA580C' },
      { name: 'Done', color: '#16A34A', isDone: true },
    ],
  },
  hiring: {
    label: 'Hiring',
    columns: [
      { name: 'Applied', color: '#64748B' },
      { name: 'Screen', color: '#0891B2' },
      { name: 'Interview', color: '#7C3AED' },
      { name: 'Offer', color: '#16A34A', isDone: true },
    ],
  },
  blank: { label: 'Blank', columns: [] },
} satisfies Record<string, { label: string; columns: ColumnSeed[] }>;

export type TemplateId = keyof typeof TEMPLATES;
