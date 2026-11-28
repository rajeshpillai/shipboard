import { Show } from 'solid-js';
import { createColumn } from '../../lib/boards';
import { useBusy, useClearOnSubmit, useFormError } from '../forms';

export default function NewColumn(props: { boardId: string }) {
  const busy = useBusy(createColumn);
  const error = useFormError(createColumn);
  let input: HTMLInputElement | undefined;
  useClearOnSubmit(createColumn, () => input);
  return (
    <form
      class="column new-column"
      action={createColumn.with(props.boardId)}
      method="post"
    >
      <input ref={input} name="name" placeholder="+ Add a column" required maxlength={30} aria-label="New column name" />
      <Show when={busy()}>
        <span class="muted small">Adding…</span>
      </Show>
      <Show when={error()}>
        <p class="error">{error()}</p>
      </Show>
    </form>
  );
}
