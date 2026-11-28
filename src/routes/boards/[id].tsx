import { Title } from '@solidjs/meta';
import type { RouteDefinition, RouteProps } from '@solidjs/router';
import { useSearchParams } from '@solidjs/router';
import { For, Show, createProjection } from 'solid-js';
import { BoardContext } from '../../components/board/context';
import ColumnView from '../../components/board/ColumnView';
import NewColumn from '../../components/board/NewColumn';
import CardDialog from '../../components/board/CardDialog';
import { getBoard } from '../../lib/boards';
import { byPosition } from '../../lib/position';

export const route = {
  preload: ({ params }) => void getBoard(params.id!),
} satisfies RouteDefinition;

export default function BoardPage(props: RouteProps<'/boards/:id'>) {
  // A store that follows the server's board. `key: 'id'` keeps each card the
  // same object between loads, so only what changed is redrawn.
  const board = createProjection(() => getBoard(props.params.id!), null, { key: 'id' });
  const [search, setSearch] = useSearchParams();

  const canEdit = () => board.role !== 'viewer';
  const cardsIn = (columnId: string) =>
    board.cards.filter((c) => c.columnId === columnId).sort(byPosition);

  return (
    <BoardContext
      value={{
        board,
        canEdit,
        cardsIn,
        openCard: (cardId) => setSearch({ card: cardId }),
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
