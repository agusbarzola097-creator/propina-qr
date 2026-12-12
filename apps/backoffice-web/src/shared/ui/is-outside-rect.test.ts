import { describe, expect, it } from 'vitest';
import { isOutsideBox } from './is-outside-rect';

const BOX = { left: 100, right: 300, top: 50, bottom: 250 };

describe('isOutsideBox', () => {
  it.each([
    [{ clientX: 200, clientY: 150 }],
    [{ clientX: 100, clientY: 50 }],
    [{ clientX: 300, clientY: 250 }],
    [{ clientX: 104, clientY: 54 }],
  ])('is inside for %j (the padding counts as inside)', (point) => {
    expect(isOutsideBox(point, BOX)).toBe(false);
  });

  it.each([
    [{ clientX: 99, clientY: 150 }],
    [{ clientX: 301, clientY: 150 }],
    [{ clientX: 200, clientY: 49 }],
    [{ clientX: 200, clientY: 251 }],
  ])('is outside for %j (the backdrop)', (point) => {
    expect(isOutsideBox(point, BOX)).toBe(true);
  });
});
