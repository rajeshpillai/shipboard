// Every card and column has a position key, like "A" or "V3", and a list
// is shown sorted by key.

/** Sort by position (plain string order, not locale order). */
export function byPosition(a: { position: string }, b: { position: string }) {
  return a.position < b.position ? -1 : a.position > b.position ? 1 : 0;
}
