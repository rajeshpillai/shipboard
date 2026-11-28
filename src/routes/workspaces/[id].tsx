import { Title } from '@solidjs/meta';
import type { RouteDefinition, RouteProps } from '@solidjs/router';
import { For, Show, createMemo } from 'solid-js';
import { useBusy, useFormError } from '../../components/forms';
import { TEMPLATES, type TemplateId } from '../../lib/templates';
import { createBoard, getWorkspace } from '../../lib/workspaces';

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
                  <span class="muted">{TEMPLATES[board().template as TemplateId]?.label ?? ''}</span>
                </a>
              </li>
            )}
          </For>
        </ul>
        <NewBoard workspaceId={props.params.id!} />
      </section>
    </main>
  );
}

function NewBoard(props: { workspaceId: string }) {
  const busy = useBusy(createBoard);
  const error = useFormError(createBoard);
  return (
    <form class="stack card-form" action={createBoard.with(props.workspaceId)} method="post">
      <h3>New board</h3>
      <input name="name" placeholder="Board name, e.g. Website relaunch" required maxlength={60} aria-label="Board name" />
      <fieldset class="templates">
        <legend>Start from</legend>
        <For each={Object.entries(TEMPLATES)}>
          {([id, t]) => (
            <label class="template">
              <input type="radio" name="template" value={id} defaultChecked={id === 'simple'} />
              <strong>{t.label}</strong>
              <span class="muted">{t.columns.map((c) => c.name).join(' · ') || 'no columns'}</span>
            </label>
          )}
        </For>
      </fieldset>
      <Show when={error()}>
        <p class="error" role="alert">{error()}</p>
      </Show>
      <button type="submit" disabled={busy()}>{busy() ? 'Creating…' : 'Create board'}</button>
    </form>
  );
}
