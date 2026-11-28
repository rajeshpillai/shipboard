import { Title } from '@solidjs/meta';
import type { RouteDefinition, RouteProps } from '@solidjs/router';
import { useSearchParams } from '@solidjs/router';
import { For, Show, action, createMemo, createOptimisticStore, until } from 'solid-js';
import { BoardContext, today, type Card } from '../../components/board/context';
import ColumnView from '../../components/board/ColumnView';
import NewColumn from '../../components/board/NewColumn';
import Filters from '../../components/board/Filters';
import CardDialog from '../../components/board/CardDialog';
import { getMe } from '../../lib/auth';
import { getBoard, moveCard, moveColumn } from '../../lib/boards';
import { between, byPosition } from '../../lib/position';

export const route = {
  preload: ({ params }) => {
    void getBoard(params.id!);
    void getMe();
  },
} satisfies RouteDefinition;

export default function BoardPage(props: RouteProps<'/boards/:id'>) {
  // The live board: a new value arrives whenever anyone changes it.
  const live = createMemo(() => getBoard(props.params.id!));
  // What we draw: the live board, plus our own moves before the server confirms them.
  const [board, setBoard] = createOptimisticStore(() => live(), null, { key: 'id' });
  const me = createMemo(() => getMe());
  const [search, setSearch] = useSearchParams();

  const canEdit = () => board.role !== 'viewer';
  const cardsIn = (columnId: string) =>
    board.cards.filter((c) => c.columnId === columnId).sort(byPosition);

  const doneColumns = createMemo(() => new Set(board.columns.filter((c) => c.isDone).map((c) => c.id)));
  const matches = (card: Card) => {
    const q = String(search.q ?? '').trim().toLowerCase();
    if (q && !card.title.toLowerCase().includes(q)) return false;
    if (search.mine && card.assigneeId !== me()?.id) return false;
    if (search.label && !card.labelIds.includes(String(search.label))) return false;
    if (search.overdue) {
      // Finished work is never overdue, whichever column "done" is.
      if (!card.dueDate || card.dueDate >= today() || doneColumns().has(card.columnId)) return false;
    }
    return true;
  };

  const move = action(function* (cardId: string, columnId: string, afterId: string | null, beforeId: string | null) {
    // 1. Show the move right away.
    setBoard((b) => {
      const card = b.cards.find((c) => c.id === cardId);
      if (!card) return;
      const pos = (id: string | null) => (id ? b.cards.find((c) => c.id === id)?.position ?? null : null);
      let lo = pos(afterId);
      let hi = pos(beforeId);
      if (lo !== null && hi !== null && lo >= hi) hi = null;
      card.columnId = columnId;
      card.position = between(lo, hi);
    });
    // 2. Ask the server to make it real.
    yield moveCard(cardId, columnId, afterId, beforeId);
    // 3. Keep showing our version until the live board agrees with it.
    yield until(() => live().cards.find((c) => c.id === cardId)?.columnId === columnId, { timeout: 3000 }).catch(() => {});
  });

  const shiftColumn = action(function* (columnId: string, afterId: string | null, beforeId: string | null) {
    setBoard((b) => {
      const column = b.columns.find((c) => c.id === columnId);
      if (!column) return;
      const pos = (id: string | null) => (id ? b.columns.find((c) => c.id === id)?.position ?? null : null);
      let lo = pos(afterId);
      let hi = pos(beforeId);
      if (lo !== null && hi !== null && lo >= hi) hi = null;
      column.position = between(lo, hi);
    });
    yield moveColumn(columnId, afterId, beforeId);
    yield until(
      () => {
        const cols = [...live().columns].sort(byPosition).map((c) => c.id);
        const at = cols.indexOf(columnId);
        return afterId ? cols[at - 1] === afterId : cols[at + 1] === beforeId;
      },
      { timeout: 3000 },
    ).catch(() => {});
  });

  return (
    <BoardContext
      value={{
        board,
        canEdit,
        me: () => me()?.id,
        cardsIn,
        visibleCards: (columnId) => cardsIn(columnId).filter(matches),
        openCard: (cardId) => setSearch({ card: cardId }),
        moveCard: (...args) => void move(...args),
        moveColumn: (...args) => void shiftColumn(...args),
      }}
    >
      <main class="board-page">
        <Title>{`${board.board.name} - Shipboard`}</Title>
        <header class="board-head">
          <div>
            <p class="crumbs">
              <a href="/workspaces">Workspaces</a> / <a href={`/workspaces/${board.board.workspaceId}`}>{board.board.workspaceName}</a> /
            </p>
            <h1>
              {board.board.name}
              <Show when={!canEdit()}>
                {' '}<span class="role role-viewer">read only</span>
              </Show>
            </h1>
          </div>
          <Filters />
        </header>
        <div class="columns">
          <For each={[...board.columns].sort(byPosition)} keyed={(c) => c.id}>
            {(column) => <ColumnView column={column()} />}
          </For>
          <Show when={canEdit()}>
            <NewColumn boardId={props.params.id!} />
          </Show>
        </div>
        <Show when={search.card && board.cards.find((c) => c.id === search.card)}>
          <CardDialog cardId={String(search.card)} onClose={() => setSearch({ card: undefined })} />
        </Show>
      </main>
    </BoardContext>
  );
}
