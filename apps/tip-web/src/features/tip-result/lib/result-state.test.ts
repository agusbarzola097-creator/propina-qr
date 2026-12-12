import type { TipResult } from '@propina/bff-contract';
import { describe, expect, it } from 'vitest';
import {
  initialResultState,
  resultReducer,
  resultTitleKey,
  retryHrefOf,
  shouldKeepPolling,
  type ResultState,
} from './result-state';

const tip = (status: TipResult['status']): TipResult => ({
  tipId: '00000000-0000-4000-8000-000000000001',
  status,
  amountCents: 200_000,
  currency: 'ARS',
  staff: { displayName: 'Ana Pérez', publicCode: '7KQ2M9XH4P' },
  restaurant: { name: 'Bar Central' },
  paidAt: null,
});
const found = (status: TipResult['status']) => ({ kind: 'found', tip: tip(status) }) as const;
const at = new Date('2026-12-07T15:06:00Z');
const processing: ResultState = {
  ...initialResultState,
  view: found('pending'),
  windowOver: true,
};

describe('resultReducer', () => {
  it('shows a failure before the first answer', () => {
    const next = resultReducer(initialResultState, { type: 'polled', lookup: { kind: 'failed' } });
    expect(next.view).toEqual({ kind: 'failed' });
  });

  it('ignores a failure in the middle of polling', () => {
    const shown: ResultState = { ...initialResultState, view: found('pending') };
    expect(resultReducer(shown, { type: 'polled', lookup: { kind: 'failed' } })).toBe(shown);
  });

  it('retry goes back to loading and restarts the window', () => {
    const next = resultReducer(processing, { type: 'retried' });
    expect(next).toMatchObject({ view: { kind: 'loading' }, windowOver: false });
  });

  it('retry forgets the previous last check time', () => {
    const checked: ResultState = { ...processing, lastCheckedAt: new Date(0) };
    expect(resultReducer(checked, { type: 'retried' }).lastCheckedAt).toBeUndefined();
  });

  it('records the time of a check that found the payment still pending', () => {
    const next = resultReducer(processing, {
      type: 'check-finished',
      lookup: found('pending'),
      at,
    });
    expect(next).toMatchObject({ checking: false, lastCheckedAt: at });
  });

  it('does not say "still pending" after a failed check', () => {
    const next = resultReducer(
      { ...processing, checking: true },
      { type: 'check-finished', lookup: { kind: 'failed' }, at },
    );
    expect(next).toMatchObject({
      view: { kind: 'failed' },
      checking: false,
      lastCheckedAt: undefined,
    });
  });

  it('does not record a time when the check found a final state', () => {
    const next = resultReducer(processing, {
      type: 'check-finished',
      lookup: found('approved'),
      at,
    });
    expect(next.view).toEqual(found('approved'));
    expect(next.lastCheckedAt).toBeUndefined();
  });

  it('shows not found when the check gets a 404', () => {
    const next = resultReducer(processing, {
      type: 'check-finished',
      lookup: { kind: 'not-found' },
      at,
    });
    expect(next.view).toEqual({ kind: 'not-found' });
  });
});

describe('shouldKeepPolling', () => {
  it('continues only while pending, or after a failure once a tip was seen', () => {
    expect(shouldKeepPolling(found('pending'), false)).toBe(true);
    expect(shouldKeepPolling(found('approved'), true)).toBe(false);
    expect(shouldKeepPolling({ kind: 'not-found' }, true)).toBe(false);
    expect(shouldKeepPolling({ kind: 'failed' }, true)).toBe(true);
    expect(shouldKeepPolling({ kind: 'failed' }, false)).toBe(false);
  });
});

describe('resultTitleKey', () => {
  it('is the same for loading and a pending answer inside the window', () => {
    expect(resultTitleKey({ kind: 'loading' }, false)).toBe(
      resultTitleKey(found('pending'), false),
    );
  });

  it('changes when the window is over or the status changes', () => {
    expect(resultTitleKey(found('pending'), true)).toBe('processing');
    expect(resultTitleKey(found('approved'), false)).toBe('approved');
    expect(resultTitleKey({ kind: 'not-found' }, false)).toBe('not-found');
  });
});

describe('retryHrefOf', () => {
  it('builds the href from the staff code, only for a found tip', () => {
    const href = (code: string) => `/t/${code}`;
    expect(retryHrefOf(found('rejected'), href)).toBe('/t/7KQ2M9XH4P');
    expect(retryHrefOf({ kind: 'loading' }, href)).toBeUndefined();
  });
});
