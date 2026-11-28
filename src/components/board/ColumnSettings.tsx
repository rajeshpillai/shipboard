import { For, Show, onSettled } from 'solid-js';
import { deleteColumn, updateColumn } from '../../lib/boards';
import { COLORS } from '../../lib/templates';
import { useBusy, useFormError } from '../forms';
import { useBoard, type Column } from './context';

/** Rename, recolour, mark as done, set a WIP limit, or delete a column. */
export default function ColumnSettings(props: { column: Column; onClose: () => void }) {
  const ctx = useBoard();
  const saving = useBusy(updateColumn);
  const saveError = useFormError(updateColumn);
  const deleteError = useFormError(deleteColumn);
  const others = () => ctx.board.columns.filter((c) => c.id !== props.column.id);
  const cardCount = () => ctx.cardsIn(props.column.id).length;
  let dialog: HTMLDialogElement | undefined;

  onSettled(() => dialog?.showModal());
  // Close when a save or delete worked; the dialog's onClose tells the column.
  updateColumn.onSettled((s) => !s.error && dialog?.close());
  deleteColumn.onSettled((s) => !s.error && !(s.result as { error?: string } | undefined)?.error && dialog?.close());

  return (
    <dialog ref={dialog} class="dialog" onClose={() => props.onClose()} aria-label={`Column ${props.column.name}`}>
      <form class="stack" action={updateColumn.with(props.column.id)} method="post">
        <h2>Column settings</h2>
        <label>
          Name
          <input name="name" defaultValue={props.column.name} required maxlength={30} />
        </label>
        <fieldset class="swatches">
          <legend>Colour</legend>
          <For each={COLORS}>
            {(color) => (
              <label class="swatch" style={{ background: color }}>
                <input type="radio" name="color" value={color} defaultChecked={color === props.column.color} aria-label={color} />
              </label>
            )}
          </For>
        </fieldset>
        <label class="check">
          <input type="checkbox" name="isDone" defaultChecked={props.column.isDone} />
          Cards here are <strong>done</strong> (they never count as overdue)
        </label>
        <label>
          Work-in-progress limit <span class="muted">(empty = no limit)</span>
          <input name="wipLimit" type="number" min="1" max="99" defaultValue={props.column.wipLimit ?? ''} />
        </label>
        <Show when={saveError()}>
          <p class="error" role="alert">{saveError()}</p>
        </Show>
        <div class="row end">
          <button type="button" class="link" onClick={() => dialog?.close()}>Cancel</button>
          <button type="submit" disabled={saving()}>{saving() ? 'Saving…' : 'Save'}</button>
        </div>
      </form>

      <form class="stack danger-zone" action={deleteColumn.with(props.column.id)} method="post">
        <h3>Delete this column</h3>
        <Show
          when={cardCount() > 0}
          fallback={<p class="muted">It has no cards.</p>}
        >
          <label>
            Move its {cardCount()} card{cardCount() === 1 ? '' : 's'} to
            <select name="moveTo" required>
              <option value="">Choose a column…</option>
              <For each={others()} keyed={(c) => c.id}>{(c) => <option value={c().id}>{c().name}</option>}</For>
            </select>
          </label>
        </Show>
        <Show when={deleteError()}>
          <p class="error" role="alert">{deleteError()}</p>
        </Show>
        <button type="submit" class="danger">Delete column</button>
      </form>
    </dialog>
  );
}
