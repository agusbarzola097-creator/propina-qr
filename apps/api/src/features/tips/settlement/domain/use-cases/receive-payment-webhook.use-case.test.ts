import { beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import type { Tip } from '../../../domain/tip.entity.js';
import type { SettlementLog } from '../repositories/settlement-log.repository.js';
import { FakeTipSettlementRepository } from '../../testing/fake-tip-settlement.repository.js';
import {
  ReceivePaymentWebhookUseCase,
  type ReceivePaymentWebhookInput,
} from './receive-payment-webhook.use-case.js';

const NOW = new Date('2026-12-07T15:00:00.000Z');
const TIP_ID = '0b5f2a9e-3c1d-4f7a-9a51-6f0d2b8e4c11';
const pendingTip: Tip = {
  id: TIP_ID,
  status: 'pending',
  providerPaymentId: 'pay_aaaaaaaaaaaaaaaaaaaaaaaa',
  checkoutUrl: 'https://mock-pay.test/checkout/x',
  requestFingerprint: 'f',
  providerRequest: null,
};
const input: ReceivePaymentWebhookInput = {
  eventId: 'evt_aaaaaaaaaaaaaaaaaaaaaaaa',
  paymentId: 'pay_aaaaaaaaaaaaaaaaaaaaaaaa',
  status: 'approved',
  externalReference: TIP_ID,
  payload: { id: 'evt_aaaaaaaaaaaaaaaaaaaaaaaa' },
};

describe('ReceivePaymentWebhookUseCase', () => {
  let settlement: FakeTipSettlementRepository;
  let log: { error: Mock<SettlementLog['error']> };
  let useCase: ReceivePaymentWebhookUseCase;

  beforeEach(() => {
    settlement = new FakeTipSettlementRepository();
    settlement.tips.set(TIP_ID, pendingTip);
    log = { error: vi.fn<SettlementLog['error']>() };
    useCase = new ReceivePaymentWebhookUseCase(settlement, log, () => NOW);
  });

  it('records the event with the approval transition for a pending tip', async () => {
    expect(await useCase.execute(input)).toEqual({ duplicate: false });
    expect(settlement.events).toEqual([
      expect.objectContaining({
        tipId: TIP_ID,
        providerEventId: input.eventId,
        type: 'payment.updated',
        transition: { status: 'approved', paidAt: NOW },
      }),
    ]);
  });

  it('records a duplicate event once and reports it', async () => {
    await useCase.execute(input);
    expect(await useCase.execute(input)).toEqual({ duplicate: true });
    expect(settlement.events).toHaveLength(1);
  });

  it('keeps the event but asks for no transition when the tip is already final', async () => {
    settlement.tips.set(TIP_ID, { ...pendingTip, status: 'rejected' });
    await useCase.execute(input);
    expect(settlement.events[0]?.transition).toBeNull();
  });

  it('answers 404 for an unknown tip and stores nothing', async () => {
    await expect(
      useCase.execute({ ...input, externalReference: '99999999-9999-4999-8999-999999999999' }),
    ).rejects.toMatchObject({ statusCode: 404, code: 'TIP_NOT_FOUND' });
    expect(settlement.events).toEqual([]);
  });

  it('answers 409 and logs an error when the tip belongs to another payment', async () => {
    await expect(
      useCase.execute({ ...input, paymentId: 'pay_bbbbbbbbbbbbbbbbbbbbbbbb' }),
    ).rejects.toMatchObject({ statusCode: 409, code: 'PAYMENT_MISMATCH' });
    expect(settlement.events).toEqual([]);
    expect(log.error).toHaveBeenCalledTimes(1);
  });

  it('accepts a payment for a tip that has none yet', async () => {
    settlement.tips.set(TIP_ID, { ...pendingTip, providerPaymentId: null });
    await useCase.execute(input);
    expect(settlement.events[0]?.providerPaymentId).toBe(input.paymentId);
  });
});
