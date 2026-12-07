import type { Tip, TipTransition } from '../../../domain/tip.entity.js';

export type PaymentEventType = 'payment.updated' | 'reconciliation';

export interface PaymentEventCommand {
  readonly tipId: string;
  readonly providerPaymentId: string;
  readonly providerEventId: string;
  readonly type: PaymentEventType;
  readonly payload: unknown;
  /** Null when the tip is already final: the event is kept and the tip stays as it is. */
  readonly transition: TipTransition | null;
}

export type PaymentEventResult = 'recorded' | 'duplicate';

export interface ReconciliationWindow {
  /** Only pending tips created at or before this instant. */
  readonly createdBefore: Date;
  readonly now: Date;
  readonly leaseUntil: Date;
  readonly limit: number;
}

export interface ReconcilableTip {
  readonly id: string;
  readonly providerPaymentId: string | null;
}

export interface TipSettlementRepository {
  findTip(tipId: string): Promise<Tip | null>;
  /**
   * One transaction: stores the event (a repeated `providerEventId` ends as 'duplicate',
   * touching nothing) and applies the transition only if the tip is still pending.
   */
  recordPaymentEvent(command: PaymentEventCommand): Promise<PaymentEventResult>;
  /** Moves a pending tip that never got a payment to expired; a no-op for any other tip. */
  expireWithoutPayment(tipId: string): Promise<void>;
  /** Atomically leases the due tips, so two callers never receive the same one. */
  claimForReconciliation(window: ReconciliationWindow): Promise<ReconcilableTip[]>;
}
