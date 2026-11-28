import { createContext, useContext } from 'solid-js';
import type { Store } from 'solid-js';
import type { BoardData } from '../../server/board-data';

export type Board = BoardData;
export type Card = BoardData['cards'][number];
export type Column = BoardData['columns'][number];

/** What every part of the board page can reach without passing props down. */
export type BoardContextValue = {
  board: Store<Board>;
  canEdit: () => boolean;
  me: () => string | undefined;
  /** The cards to show in a column, after the filters, in order. */
  visibleCards: (columnId: string) => Card[];
  /** All cards in a column (for the count and the WIP limit). */
  cardsIn: (columnId: string) => Card[];
  openCard: (cardId: string) => void;
  /** Move a card (optimistically), between two neighbours. */
  moveCard: (cardId: string, columnId: string, afterId: string | null, beforeId: string | null) => void;
  moveColumn: (columnId: string, afterId: string | null, beforeId: string | null) => void;
};

export const BoardContext = createContext<BoardContextValue>();

export function useBoard() {
  const ctx = useContext(BoardContext);
  if (!ctx) throw new Error('useBoard: no board on this page');
  return ctx;
}

/** Today's date as 'YYYY-MM-DD' in the viewer's own time zone. */
export function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}
