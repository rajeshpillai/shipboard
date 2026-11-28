// Fractional positions: every card and column has a key like "V" or "Vk",
// and a list is sorted by key. To put an item between two others we make a
// key that sorts between theirs, so a move changes ONE row.
const DIGITS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';

/** A key that sorts after `a` and before `b` (null = no limit on that side). */
export function between(a: string | null, b: string | null): string {
  if (a !== null && b !== null && a >= b) {
    throw new Error(`between: "${a}" is not before "${b}"`);
  }
  const lo = a ?? '';
  let hi = b;
  let key = '';
  for (let i = 0; ; i++) {
    const dLo = i < lo.length ? DIGITS.indexOf(lo[i]) : 0;
    const dHi = hi !== null && i < hi.length ? DIGITS.indexOf(hi[i]) : 62;
    if (dHi - dLo > 1) return key + DIGITS[(dLo + dHi) >> 1];
    key += DIGITS[dLo];
    if (dLo < dHi) hi = null; // we're already below b: only a limits us now
  }
}

/** Sort by position (plain string order, not locale order). */
export function byPosition(a: { position: string }, b: { position: string }) {
  return a.position < b.position ? -1 : a.position > b.position ? 1 : 0;
}
