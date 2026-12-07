import { describe, expect, it } from 'vitest';
import { initialsOf } from './initials.js';

describe('initialsOf', () => {
  it.each([
    ['Ana Pérez', 'AP'],
    ['ana maría de los Ángeles pérez', 'AP'],
    ['  Ana  ', 'A'],
    ['álvaro', 'Á'],
    ['', ''],
  ])('%j gives %j', (name, expected) => {
    expect(initialsOf(name)).toBe(expected);
  });
});
