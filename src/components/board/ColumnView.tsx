import { For, Show, createSignal } from 'solid-js';
import { createCard } from '../../lib/boards';
import { useBusy, useClearOnSubmit, useFormError } from '../forms';
import CardTile from './CardTile';
import ColumnSettings from './ColumnSettings';
import { useBoard, type Column } from './context';

export default function ColumnView(props: { column: Column }) {
  const ctx = useBoard();
  const [editing, setEditing] = createSignal(false);
  const busy = useBusy(createCard, (columnId) => columnId === props.column.id);
  const error = useFormError(createCard, (columnId) => columnId === props.column.id);
  let titleInput: HTMLInputElement | undefined;
  useClearOnSubmit(createCard, () => titleInput, (columnId) => columnId === props.column.id);

  const count = () => ctx.cardsIn(props.column.id).length;
  const overLimit = () => props.column.wipLimit !== null && count() > props.column.wipLimit;

  return (
    <section class="column" style={{ '--col': props.column.color }} aria-label={props.column.name}>
      <header class="column-head">
        <span class="column-dot" aria-hidden="true" />
        <h2>{props.column.name}</h2>
        <Show when={props.column.isDone}>
          <span class="done-tag" title="Cards here count as finished">done</span>
        </Show>
        <span class={{ count: true, 'over-limit': overLimit() }} title={props.column.wipLimit ? `Limit: ${props.column.wipLimit}` : undefined}>
          {count()}
          <Show when={props.column.wipLimit}>/{props.column.wipLimit}</Show>
        </span>
        <Show when={ctx.canEdit()}>
          <button class="icon" type="button" aria-label={`Edit column ${props.column.name}`} onClick={() => setEditing(true)}>
            ⋯
          </button>
        </Show>
      </header>
      <Show when={overLimit()}>
        <p class="limit-warning" role="status">Over the limit of {props.column.wipLimit}: finish something first.</p>
      </Show>

      <ol class="cards">
        <For each={ctx.cardsIn(props.column.id)} keyed={(c) => c.id}>
          {(card) => <CardTile card={card()} />}
        </For>
      </ol>

      <Show when={ctx.canEdit()}>
        <form class="add-card" action={createCard.with(props.column.id)} method="post">
          <input ref={titleInput} name="title" placeholder="+ Add a card" required maxlength={200} aria-label={`New card in ${props.column.name}`} />
          <Show when={busy()}>
            <span class="muted small">Adding…</span>
          </Show>
          <Show when={error()}>
            <p class="error" role="alert">{error()}</p>
          </Show>
        </form>
      </Show>

      <Show when={editing()}>
        <ColumnSettings column={props.column} onClose={() => setEditing(false)} />
      </Show>
    </section>
  );
}
