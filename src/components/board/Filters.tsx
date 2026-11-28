import { useSearchParams } from '@solidjs/router';
import { For } from 'solid-js';
import { useBoard } from './context';

/**
 * Filters live in the URL (?q=…&mine=1), so a filtered board can be
 * bookmarked or sent to a teammate, and Back undoes a filter.
 */
export default function Filters() {
  const ctx = useBoard();
  const [search, setSearch] = useSearchParams();
  const toggle = (key: 'mine' | 'overdue') => setSearch({ [key]: search[key] ? undefined : '1' });

  return (
    <div class="filters" role="search">
      <input
        type="search"
        placeholder="Search cards"
        aria-label="Search cards"
        value={String(search.q ?? '')}
        onInput={(e) => setSearch({ q: e.currentTarget.value || undefined })}
      />
      <button type="button" class="pill" aria-pressed={search.mine ? 'true' : 'false'} onClick={() => toggle('mine')}>
        My cards
      </button>
      <button type="button" class="pill" aria-pressed={search.overdue ? 'true' : 'false'} onClick={() => toggle('overdue')}>
        Overdue
      </button>
      <select
        aria-label="Filter by label"
        value={String(search.label ?? '')}
        onChange={(e) => setSearch({ label: e.currentTarget.value || undefined })}
      >
        <option value="">All labels</option>
        <For each={ctx.board.labels}>{(l) => <option value={l.id}>{l.name}</option>}</For>
      </select>
    </div>
  );
}
