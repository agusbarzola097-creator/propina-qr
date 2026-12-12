import { describe, expect, it } from 'vitest';
import type { BffReply } from '../../../shared/bff/transport';
import { mapStaffReply } from './staff.server';

const response = (status: number, body: unknown = undefined): BffReply => ({
  kind: 'response',
  status,
  body,
  retryAfterSeconds: undefined,
});

const staff = {
  publicCode: '7KQ2M9XH4P',
  displayName: 'Ana Pérez',
  initials: 'AP',
  avatarUrl: null,
  restaurant: { name: 'Bar Central' },
  currency: 'ARS',
  amount: { minCents: 10000, maxCents: 10000000, suggestedCents: [100000, 200000, 500000] },
};

describe('mapStaffReply', () => {
  it('returns the staff when the body matches the contract', () => {
    expect(mapStaffReply(response(200, staff))).toEqual({ kind: 'found', staff });
  });

  it('treats 404 as a QR that is not available', () => {
    expect(
      mapStaffReply(response(404, { error: { code: 'STAFF_NOT_FOUND', message: '' } })),
    ).toEqual({ kind: 'not-found' });
  });

  it.each([
    [{ kind: 'unreachable' } as BffReply],
    [response(502)],
    [response(500)],
    [response(200, { displayName: 'sin el resto' })],
  ])('treats %j as a load failure', (reply) => {
    expect(mapStaffReply(reply)).toEqual({ kind: 'failed' });
  });
});
