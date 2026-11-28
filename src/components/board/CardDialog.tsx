import { For, Loading, Show, createMemo, onSettled } from 'solid-js';
import { createLabel, deleteCard, getCard, toggleLabel, updateCard } from '../../lib/boards';
import { COLORS } from '../../lib/templates';
import { useBusy, useFormError } from '../forms';
import { useBoard } from './context';

/** Everything about one card: edit it, label it, delete it. */
export default function CardDialog(props: { cardId: string; onClose: () => void }) {
  const ctx = useBoard();
  const summary = () => ctx.board.cards.find((c) => c.id === props.cardId)!;
  const detail = createMemo(() => getCard(props.cardId));
  const saving = useBusy(updateCard);
  const saveError = useFormError(updateCard);
  const labelError = useFormError(createLabel);
  let dialog: HTMLDialogElement | undefined;

  onSettled(() => dialog?.showModal());
  updateCard.onSettled((s) => {
    const result = s.result as { ok: boolean } | undefined;
    if (result?.ok) dialog?.close();
  });
  deleteCard.onSettled(() => dialog?.close());

  return (
    <dialog ref={dialog} class="dialog wide" onClose={() => props.onClose()} aria-label="Card">
      <Loading fallback={<p class="muted">Loading card…</p>}>
        <form class="stack" action={updateCard.with(props.cardId)} method="post">
          <input class="title-input" name="title" defaultValue={detail().title} required maxlength={200} aria-label="Title" />
          <label>
            Due date
            <input name="dueDate" type="date" defaultValue={detail().dueDate ?? ''} />
          </label>
          <label>
            Description
            <textarea name="description" rows="4" maxlength={5000} defaultValue={detail().description} />
          </label>
          <Show when={saveError()}>
            <p class="error" role="alert">{saveError()}</p>
          </Show>
          <div class="row end">
            <button type="button" class="link" onClick={() => dialog?.close()}>Close</button>
            <button type="submit" disabled={saving()}>{saving() ? 'Saving…' : 'Save'}</button>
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
                  >
                    {l.name}
                  </button>
                </form>
              )}
            </For>
          </div>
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
        </section>

        <form class="danger-zone" action={deleteCard.with(props.cardId)} method="post">
          <button class="small danger" type="submit">Delete card</button>
        </form>
      </Loading>
    </dialog>
  );
}
