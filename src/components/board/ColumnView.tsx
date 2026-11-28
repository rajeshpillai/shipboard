import { For, Show } from 'solid-js';
import CardTile from './CardTile';
import { useBoard, type Column } from './context';

export default function ColumnView(props: { column: Column }) {
  const ctx = useBoard();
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
      </header>
      <Show when={overLimit()}>
        <p class="limit-warning" role="status">Over the limit of {props.column.wipLimit}: finish something first.</p>
      </Show>

      <ol class="cards">
        <For each={ctx.cardsIn(props.column.id)} keyed={(c) => c.id}>
          {(card) => <CardTile card={card()} />}
        </For>
      </ol>
    </section>
  );
}
