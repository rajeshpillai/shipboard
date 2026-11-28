import { Title } from '@solidjs/meta';
import type { RouteDefinition, RouteProps } from '@solidjs/router';
import { For, Show, createMemo, createSignal } from 'solid-js';
import { useBusy, useFormError } from '../../components/forms';
import { TEMPLATES, type TemplateId } from '../../lib/templates';
import {
  changeRole,
  createBoard,
  createInvite,
  getWorkspace,
  removeMember,
  revokeInvite,
} from '../../lib/workspaces';

export const route = {
  preload: ({ params }) => void getWorkspace(params.id!),
} satisfies RouteDefinition;

export default function Workspace(props: RouteProps<'/workspaces/:id'>) {
  const data = createMemo(() => getWorkspace(props.params.id!));
  const isOwner = () => data().role === 'owner';
  const canEdit = () => data().role !== 'viewer';

  return (
    <main class="page">
      <Title>{`${data().workspace.name} - Shipboard`}</Title>
      <p class="crumbs">
        <a href="/workspaces">Workspaces</a> /
      </p>
      <h1>
        {data().workspace.name} <span class={`role role-${data().role}`}>{data().role}</span>
      </h1>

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
        <Show when={canEdit()}>
          <NewBoard workspaceId={props.params.id!} />
        </Show>
      </section>

      <section>
        <h2>People</h2>
        <table class="people">
          <tbody>
            <For each={data().members} keyed={(m) => m.id}>
              {(m) => (
                <tr>
                  <td>
                    {m().name} <span class="muted">{m().email}</span>
                  </td>
                  <td>
                    <Show when={isOwner() && m().id !== data().me} fallback={<span class={`role role-${m().role}`}>{m().role}</span>}>
                      <form class="row" action={changeRole.with(props.params.id!, m().id)} method="post">
                        <select name="role" aria-label={`Role for ${m().name}`}>
                          <For each={['owner', 'member', 'viewer']}>
                            {(r) => <option value={r} defaultSelected={r === m().role}>{r}</option>}
                          </For>
                        </select>
                        <button class="small" type="submit">Save</button>
                      </form>
                    </Show>
                  </td>
                  <td>
                    <Show when={isOwner() && m().id !== data().me}>
                      <form action={removeMember.with(props.params.id!, m().id)} method="post">
                        <button class="small danger" type="submit">Remove</button>
                      </form>
                    </Show>
                  </td>
                </tr>
              )}
            </For>
          </tbody>
        </table>
        <Show when={isOwner()}>
          <Invites workspaceId={props.params.id!} invites={data().invites} />
        </Show>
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

function Invites(props: {
  workspaceId: string;
  invites: { id: string; role: string; expiresAt: Date }[];
}) {
  // The link is shown once, right after it's made: the server keeps only a hash.
  const [link, setLink] = createSignal('');
  createInvite.onSettled((s) => {
    const result = s.result as { link?: string } | undefined;
    if (result?.link) setLink(result.link);
  });
  const busy = useBusy(createInvite);

  return (
    <div class="invites">
      <h3>Invite someone</h3>
      <form class="row" action={createInvite.with(props.workspaceId)} method="post">
        <select name="role" aria-label="Their role">
          <option value="member">as a member (can edit)</option>
          <option value="viewer">as a viewer (read only)</option>
        </select>
        <button type="submit" disabled={busy()}>{busy() ? 'Making link…' : 'Make invite link'}</button>
      </form>
      <Show when={link()}>
        <p class="invite-link">
          Send this link (it works once, for 7 days):
          <input readonly value={link()} onFocus={(e) => e.currentTarget.select()} aria-label="Invite link" />
        </p>
      </Show>
      <Show when={props.invites.length > 0}>
        <ul class="plain">
          <For each={props.invites} keyed={(inv) => inv.id}>
            {(inv) => (
              <li class="row">
                <span>
                  Open invite ({inv().role}), expires {new Date(inv().expiresAt).toLocaleDateString()}
                </span>
                <form action={revokeInvite.with(props.workspaceId, inv().id)} method="post">
                  <button class="small" type="submit">Cancel</button>
                </form>
              </li>
            )}
          </For>
        </ul>
      </Show>
    </div>
  );
}
