import { expect, it } from 'vitest';
import { tipCount } from './labels';

it.each([
  [0, '0 propinas'],
  [1, '1 propina'],
  [2, '2 propinas'],
])('tipCount(%i) = %s', (count, text) => {
  expect(tipCount(count)).toBe(text);
});
