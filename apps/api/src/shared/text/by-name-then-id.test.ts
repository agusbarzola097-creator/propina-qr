import { describe, expect, it } from 'vitest';
import { byNameThenId } from './by-name-then-id.js';

const sorted = (items: { name: string; id: string }[]) =>
  [...items].sort(
    byNameThenId(
      (item) => item.name,
      (item) => item.id,
    ),
  );

describe('byNameThenId', () => {
  it('ignores case and accents', () => {
    const names = sorted([
      { name: 'zeta', id: '1' },
      { name: 'Álvaro', id: '2' },
      { name: 'alma', id: '3' },
      { name: 'Bruno', id: '4' },
    ]).map((item) => item.name);
    expect(names).toEqual(['alma', 'Álvaro', 'Bruno', 'zeta']);
  });

  it('breaks a tie on the name by id', () => {
    const ids = sorted([
      { name: 'Ana', id: 'b' },
      { name: 'ana', id: 'a' },
    ]).map((item) => item.id);
    expect(ids).toEqual(['a', 'b']);
  });
});
