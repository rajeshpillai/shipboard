import 'server-only';

// A tiny in-process change feed: after a write to a board we call
// boardChanged(id), and everyone watching that board hears about it.
// (One server process. With several, you'd need a shared bus instead.)
type Listener = () => void;
const listeners = new Map<string, Set<Listener>>();

export function boardChanged(boardId: string) {
  for (const listener of listeners.get(boardId) ?? []) listener();
}

/** Yields once per change to the board, for as long as you keep iterating. */
export async function* watchBoard(boardId: string): AsyncGenerator<void> {
  let wake: (() => void) | null = null;
  let dirty = false;
  const listener = () => {
    dirty = true;
    wake?.();
  };
  let set = listeners.get(boardId);
  if (!set) listeners.set(boardId, (set = new Set()));
  set.add(listener);
  try {
    while (true) {
      if (!dirty) await new Promise<void>((resolve) => (wake = resolve));
      dirty = false;
      wake = null;
      yield;
    }
  } finally {
    set.delete(listener);
    if (set.size === 0) listeners.delete(boardId);
  }
}

export function watcherCount(boardId: string) {
  return listeners.get(boardId)?.size ?? 0;
}
