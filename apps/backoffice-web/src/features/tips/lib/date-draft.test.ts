import { describe, expect, it } from 'vitest';
import { draftAction, settledDraft } from './date-draft';

describe('draftAction', () => {
  it.each(['0002-07-12', '0020-07-12', '0202-07-12', '1899-12-31', '20261-07-12'])(
    'waits while the year is still being typed (%s)',
    (text) => {
      expect(draftAction(text, undefined)).toEqual({ kind: 'wait' });
    },
  );

  it('commits a complete date', () => {
    expect(draftAction('2026-07-12', undefined)).toEqual({ kind: 'commit', value: '2026-07-12' });
  });

  it('does not commit the date that is already in the URL', () => {
    expect(draftAction('2026-07-12', '2026-07-12')).toEqual({ kind: 'wait' });
  });

  it('commits a cleared field only when there was a date to clear', () => {
    expect(draftAction('', '2026-07-12')).toEqual({ kind: 'commit', value: undefined });
    expect(draftAction('', undefined)).toEqual({ kind: 'wait' });
  });
});

describe('settledDraft', () => {
  it('keeps an empty or complete date', () => {
    expect(settledDraft('', '2026-01-01')).toBe('');
    expect(settledDraft('2026-07-12', undefined)).toBe('2026-07-12');
  });

  it('falls back to the committed date when unfinished', () => {
    expect(settledDraft('0202-07-12', '2026-01-01')).toBe('2026-01-01');
    expect(settledDraft('0202-07-12', undefined)).toBe('');
  });
});
