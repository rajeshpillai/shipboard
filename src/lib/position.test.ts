import { describe, expect, it } from 'vitest';
import { between, byPosition } from './position';

describe('between', () => {
  it('makes a first key, then keys after and before it', () => {
    const first = between(null, null);
    const after = between(first, null);
    const before = between(null, first);
    expect([after, first, before].sort()).toEqual([before, first, after]);
  });

  it('always fits a key between two neighbours', () => {
    expect(between('V', 'W')).toBe('VV');
    expect('V' < between('V', 'W') && between('V', 'W') < 'W').toBe(true);
  });

  it('refuses neighbours in the wrong order', () => {
    expect(() => between('b', 'a')).toThrow();
  });

  it('keeps 2000 random inserts in the right order', () => {
    // Build a list by inserting at random places, the way people drag cards.
    const list: { id: number; position: string }[] = [];
    for (let id = 0; id < 2000; id++) {
      const at = Math.floor(Math.random() * (list.length + 1));
      const position = between(list[at - 1]?.position ?? null, list[at]?.position ?? null);
      list.splice(at, 0, { id, position });
    }
    const sorted = [...list].sort(byPosition);
    expect(sorted.map((x) => x.id)).toEqual(list.map((x) => x.id));
    expect(new Set(list.map((x) => x.position)).size).toBe(list.length);
  });
});
