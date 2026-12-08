import { describe, expect, it } from 'vitest';
import type { BffReply } from '../../../shared/bff/transport';
import { fetchTipResult, mapTipReply } from './fetch-tip-result';

const response = (status: number, body: unknown = undefined): BffReply => ({
  kind: 'response',
  status,
  body,
  retryAfterSeconds: undefined,
});

const tip = {
  tipId: '0b5f2a9e-3c1d-4f7a-9a51-6f0d2b8e4c11',
  status: 'approved',
  amountCents: 200000,
  currency: 'ARS',
  staff: { displayName: 'Ana Pérez', publicCode: '7KQ2M9XH4P' },
  restaurant: { name: 'Bar Central' },
  paidAt: '2026-12-07T15:04:05.000Z',
};

describe('mapTipReply', () => {
  it('returns the tip when the body matches the contract', () => {
    expect(mapTipReply(response(200, tip))).toEqual({ kind: 'found', tip });
  });

  it('maps 404 to not found and everything else to a failure', () => {
    expect(mapTipReply(response(404)).kind).toBe('not-found');
    expect(mapTipReply(response(502)).kind).toBe('failed');
    expect(mapTipReply(response(200, { status: 'approved' })).kind).toBe('failed');
    expect(mapTipReply({ kind: 'unreachable' }).kind).toBe('failed');
  });
});

describe('fetchTipResult', () => {
  it('does not call the bff for an id that is not a UUID', async () => {
    expect(await fetchTipResult('not-a-uuid')).toEqual({ kind: 'not-found' });
  });
});
