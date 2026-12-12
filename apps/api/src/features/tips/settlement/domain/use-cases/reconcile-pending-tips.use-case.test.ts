import { beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import { FakePaymentProvider } from '../../testing/fake-payment-provider.repository.js';
import { FakeTipSettlementRepository } from '../../testing/fake-tip-settlement.repository.js';
import type { SettlementLog } from '../repositories/settlement-log.repository.js';
import { ReconcilePendingTipsUseCase } from './reconcile-pending-tips.use-case.js';

const NOW = new Date('2026-12-07T15:00:00.000Z');
const MINUTE = 60_000;

describe('ReconcilePendingTipsUseCase', () => {
  let settlement: FakeTipSettlementRepository;
  let provider: FakePaymentProvider;
  let log: { error: Mock<SettlementLog['error']> };
  let useCase: ReconcilePendingTipsUseCase;

  beforeEach(() => {
    settlement = new FakeTipSettlementRepository();
    provider = new FakePaymentProvider();
    log = { error: vi.fn<SettlementLog['error']>() };
    useCase = new ReconcilePendingTipsUseCase(
      settlement,
      provider,
      log,
      { thresholdMs: 15 * MINUTE, leaseMs: MINUTE },
      () => NOW,
    );
  });

  it('claims tips older than the threshold with a lease of its own length', async () => {
    await useCase.execute({ batchSize: 10 });
    expect(settlement.lastWindow).toEqual({
      createdBefore: new Date(NOW.getTime() - 15 * MINUTE),
      now: NOW,
      leaseUntil: new Date(NOW.getTime() + MINUTE),
      limit: 10,
    });
  });

  it('applies the provider final state as a reconciliation event', async () => {
    settlement.claimable = [{ id: 't1', providerPaymentId: 'pay_1' }];
    provider.states.set('pay_1', { status: 'approved', payload: { id: 'pay_1' } });

    expect(await useCase.execute({ batchSize: 10 })).toEqual({ claimed: 1, settled: 1 });
    expect(settlement.events).toEqual([
      {
        tipId: 't1',
        providerPaymentId: 'pay_1',
        providerEventId: 'reconcile:pay_1:approved',
        type: 'reconciliation',
        payload: { id: 'pay_1' },
        transition: { status: 'approved', paidAt: NOW },
      },
    ]);
  });

  it('leaves a payment that is still pending for the next lease', async () => {
    settlement.claimable = [{ id: 't1', providerPaymentId: 'pay_1' }];
    provider.states.set('pay_1', { status: 'pending', payload: {} });

    expect(await useCase.execute({ batchSize: 10 })).toEqual({ claimed: 1, settled: 0 });
    expect(settlement.events).toEqual([]);
  });

  it('expires a tip that never got a payment, without asking the provider', async () => {
    settlement.claimable = [{ id: 't1', providerPaymentId: null }];
    await useCase.execute({ batchSize: 10 });
    expect(settlement.expired).toEqual(['t1']);
  });

  it('logs a failing tip and goes on with the next one', async () => {
    settlement.claimable = [
      { id: 't1', providerPaymentId: 'pay_down' },
      { id: 't2', providerPaymentId: 'pay_2' },
    ];
    provider.failing.add('pay_down');
    provider.states.set('pay_2', { status: 'rejected', payload: {} });

    expect(await useCase.execute({ batchSize: 10 })).toEqual({ claimed: 2, settled: 1 });
    expect(log.error).toHaveBeenCalledTimes(1);
    expect(settlement.events.map((event) => event.tipId)).toEqual(['t2']);
  });
});
