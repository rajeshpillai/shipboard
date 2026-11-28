import { Title } from '@solidjs/meta';
import type { RouteProps } from '@solidjs/router';
import { For, createProjection } from 'solid-js';
import { BoardContext } from '../../components/board/context';
import ColumnView from '../../components/board/ColumnView';
import { getSampleBoard } from '../../lib/sample';
import { byPosition } from '../../lib/position';

// The file name is the address: this page answers /boards/website.
export default function BoardPage(props: RouteProps<'/boards/:id'>) {
  // A store made from the board. Later the same line will load it from the
  // server instead; nothing below it will need to change.
  const board = createProjection(() => getSampleBoard(props.params.id!), null, { key: 'id' });

  const cardsIn = (columnId: string) =>
    board.cards.filter((c) => c.columnId === columnId).sort(byPosition);

  return (
    <BoardContext value={{ board, cardsIn }}>
      <main class="board-page">
        <Title>{`${board.board.name} - Shipboard`}</Title>
        <header class="board-head">
          <div>
            <p class="crumbs">{board.board.workspaceName} /</p>
            <h1>{board.board.name}</h1>
          </div>
        </header>
        <div class="columns">
          <For each={[...board.columns].sort(byPosition)} keyed={(c) => c.id}>
            {(column) => <ColumnView column={column()} />}
          </For>
        </div>
      </main>
    </BoardContext>
  );
}
