import { For, Show } from 'solid-js';
import { initials, today, useBoard, type Card } from './context';

export default function CardTile(props: { card: Card }) {
  const ctx = useBoard();
  const assignee = () => ctx.board.members.find((m) => m.id === props.card.assigneeId);
  const labels = () => ctx.board.labels.filter((l) => props.card.labelIds.includes(l.id));
  const isDone = () => ctx.board.columns.find((c) => c.id === props.card.columnId)?.isDone ?? false;
  const overdue = () => !!props.card.dueDate && props.card.dueDate < today() && !isDone();

  return (
    <li
      class="card-tile"
      data-card-id={props.card.id}
      draggable={ctx.canEdit() ? 'true' : 'false'}
      onDragStart={(e) => {
        e.dataTransfer?.setData('application/x-shipboard-card', props.card.id);
        if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
      }}
    >
      <button type="button" class="card-open" onClick={() => ctx.openCard(props.card.id)}>
        <Show when={labels().length}>
          <span class="chips">
            <For each={labels()}>{(l) => <span class="chip" style={{ background: l.color }}>{l.name}</span>}</For>
          </span>
        </Show>
        <span class="card-title">{props.card.title}</span>
        <span class="card-meta">
          <Show when={props.card.dueDate}>
            <span class={{ due: true, overdue: overdue() }}>{overdue() ? 'Overdue · ' : 'Due '}{props.card.dueDate}</span>
          </Show>
          <Show when={props.card.comments}>
            <span class="muted" title="Comments">💬 {props.card.comments}</span>
          </Show>
          <Show when={assignee()}>
            {(a) => <span class="avatar" title={a().name}>{initials(a().name)}</span>}
          </Show>
        </span>
      </button>
    </li>
  );
}
