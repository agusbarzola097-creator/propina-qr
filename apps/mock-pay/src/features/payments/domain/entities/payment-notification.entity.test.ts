import { describe, expect, it } from 'vitest';
import { buildPaymentNotification } from './payment-notification.entity.js';
import type { Payment } from './payment.entity.js';

const NOW = new Date('2026-12-07T15:00:00.000Z');
const payment: Payment = {
  id: 'pay_8fK2q9LmZx4TbV7nR1sYc3Ud',
  status: 'approved',
  amount: 100,
  currency: 'ARS',
  description: 'd',
  externalReference: '0b5f2a9e',
  notificationUrl: 'https://n.test',
  returnUrl: 'https://r.test',
  requestFingerprint: 'f',
  createdAt: NOW,
  updatedAt: NOW,
  expiresAt: NOW,
};

describe('buildPaymentNotification', () => {
  it('writes the contract body with its keys in order and no spaces', () => {
    const { event } = buildPaymentNotification(
      payment,
      'approved',
      { duplicate: false, delaySeconds: 0 },
      NOW,
    );
    expect(event.body).toBe(
      `{"id":"${event.id}","type":"payment.updated","data":{"payment_id":"pay_8fK2q9LmZx4TbV7nR1sYc3Ud","status":"approved","external_reference":"0b5f2a9e"}}`,
    );
  });

  it('plans one delivery, or two at the same instant in duplicate mode', () => {
    const single = buildPaymentNotification(
      payment,
      'approved',
      { duplicate: false, delaySeconds: 0 },
      NOW,
    );
    const doubled = buildPaymentNotification(
      payment,
      'approved',
      { duplicate: true, delaySeconds: 30 },
      NOW,
    );
    expect(single.deliveries).toHaveLength(1);
    expect(doubled.deliveries).toHaveLength(2);
    const [first, second] = doubled.deliveries;
    expect(first?.id).not.toBe(second?.id);
    expect(first?.nextAttemptAt).toEqual(new Date('2026-12-07T15:00:30.000Z'));
    expect(second?.nextAttemptAt).toEqual(first?.nextAttemptAt);
  });
});
