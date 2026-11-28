import { Title } from '@solidjs/meta';
import type { RouteDefinition } from '@solidjs/router';
import { For, Show, createMemo } from 'solid-js';
import { useBusy, useFormError } from '../../components/forms';
import { createWorkspace, getWorkspaces } from '../../lib/workspaces';

export const route = {
  preload: () => void getWorkspaces(),
} satisfies RouteDefinition;

export default function Workspaces() {
  const workspaces = createMemo(() => getWorkspaces());
  const busy = useBusy(createWorkspace);
  const error = useFormError(createWorkspace);

  return (
    <main class="page narrow">
      <Title>Workspaces - Shipboard</Title>
      <h1>Your workspaces</h1>
      <ul class="tiles">
        <For each={workspaces()} keyed={(ws) => ws.id} fallback={<li class="muted">No workspaces yet. Make your first one below.</li>}>
          {(ws) => (
            <li>
              <a class="tile" href={`/workspaces/${ws().id}`}>
                <strong>{ws().name}</strong>
                <span class={`role role-${ws().role}`}>{ws().role}</span>
              </a>
            </li>
          )}
        </For>
      </ul>

      <h2>New workspace</h2>
      <form class="row" action={createWorkspace} method="post">
        <input name="name" placeholder="e.g. Acme product team" required maxlength={60} aria-label="Workspace name" />
        <button type="submit" disabled={busy()}>{busy() ? 'Creating…' : 'Create'}</button>
      </form>
      <Show when={error()}>
        <p class="error" role="alert">{error()}</p>
      </Show>
    </main>
  );
}
