import { decideTransition, isFinalTipStatus } from '../../../domain/tip.entity.js';
import type { PaymentProviderRepository } from '../repositories/payment-provider.repository.js';
import type { SettlementLog } from '../repositories/settlement-log.repository.js';
import type {
  ReconcilableTip,
  TipSettlementRepository,
} from '../repositories/tip-settlement.repository.js';

export interface ReconcilePendingTipsInput {
  readonly batchSize: number;
}
export interface ReconcilePendingTipsOutput {
  readonly claimed: number;
  readonly settled: number;
}

export interface ReconciliationTiming {
  /** A pending tip is only reconciled once it is this old. */
  readonly thresholdMs: number;
  /** How long a claimed tip is left alone, whether or not the check succeeds. */
  readonly leaseMs: number;
}

export class ReconcilePendingTipsUseCase {
  constructor(
    private readonly settlement: TipSettlementRepository,
    private readonly provider: PaymentProviderRepository,
    private readonly log: SettlementLog,
    private readonly timing: ReconciliationTiming,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async execute(input: ReconcilePendingTipsInput): Promise<ReconcilePendingTipsOutput> {
    const now = this.now();
    const due = await this.settlement.claimForReconciliation({
      createdBefore: new Date(now.getTime() - this.timing.thresholdMs),
      now,
      leaseUntil: new Date(now.getTime() + this.timing.leaseMs),
      limit: input.batchSize,
    });

    let settled = 0;
    for (const tip of due) {
      // One failing tip is retried when its lease runs out, and must not stop the others.
      try {
        if (await this.reconcile(tip)) settled += 1;
      } catch (error) {
        this.log.error({ err: error, tipId: tip.id }, 'reconciling a tip failed');
      }
    }
    return { claimed: due.length, settled };
  }

  private async reconcile(tip: ReconcilableTip): Promise<boolean> {
    if (tip.providerPaymentId === null) {
      await this.settlement.expireWithoutPayment(tip.id);
      return true;
    }
    const payment = await this.provider.getPayment(tip.providerPaymentId);
    if (!isFinalTipStatus(payment.status)) return false;

    const result = await this.settlement.recordPaymentEvent({
      tipId: tip.id,
      providerPaymentId: tip.providerPaymentId,
      providerEventId: `reconcile:${tip.providerPaymentId}:${payment.status}`,
      type: 'reconciliation',
      // Pending when claimed; the conditional write settles a race with the webhook.
      transition: decideTransition({ status: 'pending' }, payment.status, this.now()),
      payload: payment.payload,
    });
    return result === 'recorded';
  }
}
