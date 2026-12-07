import { describe, expect, it } from 'vitest';
import {
  canTransition,
  isFinal,
  resolveConfirmation,
  type Payment,
  type PaymentStatus,
} from './payment.entity.js';

const NOW = new Date('2026-12-07T15:00:00.000Z');

const payment = (status: PaymentStatus, expiresAt = new Date(NOW.getTime() + 60_000)): Payment => ({
  id: 'pay_x',
  status,
  amount: 100,
  currency: 'ARS',
  description: 'd',
  externalReference: 'r',
  notificationUrl: 'https://n.test',
  returnUrl: 'https://r.test',
  requestFingerprint: 'f',
  createdAt: NOW,
  updatedAt: NOW,
  expiresAt,
});

describe('payment status transitions', () => {
  it('lets only a pending payment move, and only to a final status', () => {
    expect(canTransition('pending', 'approved')).toBe(true);
    expect(canTransition('pending', 'rejected')).toBe(true);
    expect(canTransition('pending', 'expired')).toBe(true);
    expect(canTransition('pending', 'pending')).toBe(false);
  });

  it.each(['approved', 'rejected', 'expired'] as const)('never changes a %s payment', (status) => {
    expect(isFinal(status)).toBe(true);
    for (const to of ['pending', 'approved', 'rejected', 'expired'] as const) {
      expect(canTransition(status, to)).toBe(false);
    }
    for (const action of ['approve', 'reject', 'leave_pending'] as const) {
      expect(resolveConfirmation(payment(status), action, NOW)).toBeNull();
    }
  });

  it('maps each action of a live pending payment', () => {
    expect(resolveConfirmation(payment('pending'), 'approve', NOW)).toBe('approved');
    expect(resolveConfirmation(payment('pending'), 'reject', NOW)).toBe('rejected');
    expect(resolveConfirmation(payment('pending'), 'leave_pending', NOW)).toBeNull();
  });

  it('expires a lapsed pending payment whatever was clicked', () => {
    const lapsed = payment('pending', NOW);
    for (const action of ['approve', 'reject', 'leave_pending'] as const) {
      expect(resolveConfirmation(lapsed, action, NOW)).toBe('expired');
    }
  });
});
