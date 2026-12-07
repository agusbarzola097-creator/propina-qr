import type { DeliveryStatus } from '../delivery-retry.entity.js';

export interface DueDelivery {
  readonly id: string;
  readonly attempts: number;
  readonly body: string;
  readonly notificationUrl: string;
}

export interface AttemptRecord {
  readonly status: DeliveryStatus;
  readonly attempts: number;
  readonly nextAttemptAt: Date | null;
  readonly lastStatusCode: number | null;
  readonly lastError: string | null;
  readonly attemptedAt: Date;
}

export interface WebhookDeliveryRepository {
  /** Leases up to `limit` pending deliveries that are due, so no other run picks them up. */
  claimDue(now: Date, leaseUntil: Date, limit: number): Promise<DueDelivery[]>;
  /**
   * Stores the outcome of an attempt and releases the lease taken at `leaseUntil`. Returns false,
   * storing nothing, when that lease is no longer the delivery's.
   */
  recordAttempt(id: string, leaseUntil: Date, record: AttemptRecord): Promise<boolean>;
}
