import { Title } from '@solidjs/meta';
import type { RouteDefinition } from '@solidjs/router';
import { For, createMemo } from 'solid-js';
import { getWorkspaces } from '../../lib/workspaces';

export const route = {
  preload: () => void getWorkspaces(),
} satisfies RouteDefinition;

export default function Workspaces() {
  const workspaces = createMemo(() => getWorkspaces());

  return (
    <main class="page narrow">
      <Title>Workspaces - Shipboard</Title>
      <h1>Workspaces</h1>
      <ul class="tiles">
        <For each={workspaces()} keyed={(ws) => ws.id} fallback={<li class="muted">No workspaces yet. Run npm run seed.</li>}>
          {(ws) => (
            <li>
              <a class="tile" href={`/workspaces/${ws().id}`}>
                <strong>{ws().name}</strong>
              </a>
            </li>
          )}
        </For>
      </ul>
    </main>
  );
}
