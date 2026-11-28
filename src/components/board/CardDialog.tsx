import { For, Loading, Show, createMemo, onSettled } from 'solid-js';
import { addComment, createLabel, deleteCard, getCard, toggleLabel, updateCard } from '../../lib/boards';
import { byPosition } from '../../lib/position';
import { COLORS } from '../../lib/templates';
import { useBusy, useClearOnSubmit, useFormError } from '../forms';
import { useBoard } from './context';

/** Everything about one card: edit it, label it, move it, talk about it. */
export default function CardDialog(props: { cardId: string; onClose: () => void }) {
  const ctx = useBoard();
  const summary = () => ctx.board.cards.find((c) => c.id === props.cardId)!;
  const detail = createMemo(() => getCard(props.cardId));
  const saving = useBusy(updateCard);
  const saveError = useFormError(updateCard);
  const commentError = useFormError(addComment);
  const labelError = useFormError(createLabel);
  let dialog: HTMLDialogElement | undefined;
  let commentBox: HTMLTextAreaElement | undefined;

  onSettled(() => dialog?.showModal());
  updateCard.onSettled((s) => {
    const result = s.result as { ok: boolean } | undefined;
    if (result?.ok) dialog?.close();
  });
  deleteCard.onSettled(() => dialog?.close());
  useClearOnSubmit(addComment, () => commentBox);

  const columnsInOrder = () => [...ctx.board.columns].sort(byPosition);

  return (
    <dialog ref={dialog} class="dialog wide" onClose={() => props.onClose()} aria-label="Card">
      <Loading fallback={<p class="muted">Loading card…</p>}>
        <form class="stack" action={updateCard.with(props.cardId)} method="post">
          {/* The version we started from: the server refuses to save over a newer one. */}
          <input type="hidden" name="seen" value={detail().updatedAt} />
          <input class="title-input" name="title" defaultValue={detail().title} required maxlength={200} aria-label="Title" disabled={!ctx.canEdit()} />
          <div class="grid-2">
            <label>
              Assignee
              <select name="assigneeId" disabled={!ctx.canEdit()}>
                <option value="">Nobody</option>
                <For each={ctx.board.members}>
                  {(m) => <option value={m.id} defaultSelected={m.id === detail().assigneeId}>{m.name}</option>}
                </For>
              </select>
            </label>
            <label>
              Due date
              <input name="dueDate" type="date" defaultValue={detail().dueDate ?? ''} disabled={!ctx.canEdit()} />
            </label>
          </div>
          <label>
            Description
            <textarea name="description" rows="4" maxlength={5000} disabled={!ctx.canEdit()} defaultValue={detail().description} />
          </label>
          <Show when={saveError()}>
            <p class="error" role="alert">{saveError()}</p>
          </Show>
          <div class="row end">
            <button type="button" class="link" onClick={() => dialog?.close()}>Close</button>
            <Show when={ctx.canEdit()}>
              <button type="submit" disabled={saving()}>{saving() ? 'Saving…' : 'Save'}</button>
            </Show>
          </div>
        </form>

        <section class="stack">
          <h3>Labels</h3>
          <div class="chips">
            <For each={ctx.board.labels}>
              {(l) => (
                // A tiny form per label: clicking posts the toggle, like any other change.
                <form action={toggleLabel.with(props.cardId, l.id)} method="post">
                  <button
                    type="submit"
                    class="chip toggle"
                    style={{ '--chip': l.color }}
                    aria-pressed={summary().labelIds.includes(l.id) ? 'true' : 'false'}
                    disabled={!ctx.canEdit()}
                  >
                    {l.name}
                  </button>
                </form>
              )}
            </For>
          </div>
          <Show when={ctx.canEdit()}>
            <form class="row" action={createLabel.with(ctx.board.board.id)} method="post">
              <input name="name" placeholder="New label" required maxlength={24} aria-label="New label name" />
              <select name="color" aria-label="Label colour">
                <For each={COLORS}>{(c) => <option value={c} style={{ color: c }}>■ {c}</option>}</For>
              </select>
              <button class="small" type="submit">Add label</button>
            </form>
            <Show when={labelError()}>
              <p class="error">{labelError()}</p>
            </Show>
          </Show>
        </section>

        <Show when={ctx.canEdit()}>
          <section class="row">
            <label>
              Move to{' '}
              <select
                value={summary().columnId}
                onChange={(e) => ctx.moveCard(props.cardId, e.currentTarget.value, null, null)}
              >
                <For each={columnsInOrder()}>{(c) => <option value={c.id}>{c.name}</option>}</For>
              </select>
            </label>
          </section>
        </Show>

        <section class="stack">
          <h3>Comments</h3>
          <ol class="comments">
            <For each={detail().comments} keyed={(c) => c.id} fallback={<li class="muted">No comments yet.</li>}>
              {(c) => (
                <li>
                  <strong>{c().author}</strong> <span class="muted small">{new Date(c().createdAt).toLocaleString()}</span>
                  <p>{c().body}</p>
                </li>
              )}
            </For>
          </ol>
          <Show when={ctx.canEdit()}>
            <form class="stack" action={addComment.with(props.cardId)} method="post">
              <textarea ref={commentBox} name="body" rows="2" placeholder="Write a comment" required maxlength={2000} aria-label="Comment" />
              <Show when={commentError()}>
                <p class="error">{commentError()}</p>
              </Show>
              <button class="small" type="submit">Comment</button>
            </form>
          </Show>
        </section>

        <Show when={ctx.canEdit()}>
          <form class="danger-zone" action={deleteCard.with(props.cardId)} method="post">
            <button class="small danger" type="submit">Delete card</button>
          </form>
        </Show>
      </Loading>
    </dialog>
  );
}
