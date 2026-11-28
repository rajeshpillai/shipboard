import { Title } from '@solidjs/meta';
import type { RouteDefinition, RouteProps } from '@solidjs/router';
import { For, createMemo } from 'solid-js';
import { getWorkspace } from '../../lib/workspaces';

export const route = {
  preload: ({ params }) => void getWorkspace(params.id!),
} satisfies RouteDefinition;

export default function Workspace(props: RouteProps<'/workspaces/:id'>) {
  const data = createMemo(() => getWorkspace(props.params.id!));

  return (
    <main class="page">
      <Title>{`${data().workspace.name} - Shipboard`}</Title>
      <p class="crumbs">
        <a href="/workspaces">Workspaces</a> /
      </p>
      <h1>{data().workspace.name}</h1>

      <section>
        <h2>Boards</h2>
        <ul class="tiles">
          <For each={data().boards} keyed={(b) => b.id} fallback={<li class="muted">No boards yet.</li>}>
            {(board) => (
              <li>
                <a class="tile" href={`/boards/${board().id}`}>
                  <strong>{board().name}</strong>
                </a>
              </li>
            )}
          </For>
        </ul>
      </section>
    </main>
  );
}
