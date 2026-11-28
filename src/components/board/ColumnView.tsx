import { For, Show, createSignal } from 'solid-js';
import { createCard } from '../../lib/boards';
import { byPosition } from '../../lib/position';
import { useBusy, useClearOnSubmit, useFormError } from '../forms';
import CardTile from './CardTile';
import ColumnSettings from './ColumnSettings';
import { useBoard, type Column } from './context';

const CARD = 'application/x-shipboard-card';
const COLUMN = 'application/x-shipboard-column';

export default function ColumnView(props: { column: Column }) {
  const ctx = useBoard();
  const [dropIndex, setDropIndex] = createSignal<number | null>(null);
  const [columnDrop, setColumnDrop] = createSignal<'before' | 'after' | null>(null);
  const [editing, setEditing] = createSignal(false);
  const busy = useBusy(createCard, (columnId) => columnId === props.column.id);
  const error = useFormError(createCard, (columnId) => columnId === props.column.id);
  let list: HTMLOListElement | undefined;
  let titleInput: HTMLInputElement | undefined;
  useClearOnSubmit(createCard, () => titleInput, (columnId) => columnId === props.column.id);

  const count = () => ctx.cardsIn(props.column.id).length;
  const overLimit = () => props.column.wipLimit !== null && count() > props.column.wipLimit;

  /** Where in the list is the pointer? The index of the first card below it. */
  function indexAt(clientY: number) {
    const tiles = [...(list?.querySelectorAll<HTMLElement>('[data-card-id]') ?? [])];
    const i = tiles.findIndex((el) => {
      const box = el.getBoundingClientRect();
      return clientY < box.top + box.height / 2;
    });
    return i === -1 ? tiles.length : i;
  }

  function onDragOver(e: DragEvent) {
    if (!ctx.canEdit()) return;
    const types = e.dataTransfer?.types ?? [];
    if (types.includes(CARD)) {
      e.preventDefault(); // "yes, you may drop here"
      setDropIndex(indexAt(e.clientY));
    } else if (types.includes(COLUMN)) {
      e.preventDefault();
      const box = (e.currentTarget as HTMLElement).getBoundingClientRect();
      setColumnDrop(e.clientX < box.left + box.width / 2 ? 'before' : 'after');
    }
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    const cardId = e.dataTransfer?.getData(CARD);
    const columnId = e.dataTransfer?.getData(COLUMN);
    if (cardId) {
      // Neighbours in the FULL column (filters may hide some cards).
      const shown = ctx.visibleCards(props.column.id).filter((c) => c.id !== cardId);
      const i = dropIndex() ?? shown.length;
      const after = shown[i - 1]?.id ?? null;
      const before = shown[i]?.id ?? null;
      ctx.moveCard(cardId, props.column.id, after, before);
    } else if (columnId && columnId !== props.column.id) {
      const others = [...ctx.board.columns].sort(byPosition).filter((c) => c.id !== columnId);
      const at = others.findIndex((c) => c.id === props.column.id);
      if (columnDrop() === 'before') ctx.moveColumn(columnId, others[at - 1]?.id ?? null, props.column.id);
      else ctx.moveColumn(columnId, props.column.id, others[at + 1]?.id ?? null);
    }
    setDropIndex(null);
    setColumnDrop(null);
  }

  function onDragLeave(e: DragEvent) {
    // Only when the pointer really left the column, not moved onto a child.
    if (!(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node)) {
      setDropIndex(null);
      setColumnDrop(null);
    }
  }

  return (
    <section
      class="column"
      data-drop={columnDrop() ?? undefined}
      style={{ '--col': props.column.color }}
      aria-label={props.column.name}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      <header
        class="column-head"
        draggable={ctx.canEdit() ? 'true' : 'false'}
        onDragStart={(e) => {
          e.dataTransfer?.setData(COLUMN, props.column.id);
          if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
        }}
      >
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

      <ol class="cards" ref={list}>
        <For each={ctx.visibleCards(props.column.id)} keyed={(c) => c.id}>
          {(card, i) => (
            <>
              <Show when={dropIndex() === i()}>
                <li class="drop-marker" aria-hidden="true" />
              </Show>
              <CardTile card={card()} />
            </>
          )}
        </For>
        <Show when={dropIndex() === ctx.visibleCards(props.column.id).length}>
          <li class="drop-marker" aria-hidden="true" />
        </Show>
      </ol>

      <Show when={ctx.canEdit()}>
        <form
          class="add-card"
          action={createCard.with(props.column.id)}
          method="post"
        >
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
