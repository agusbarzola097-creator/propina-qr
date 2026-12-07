export type OutboxDeliveryStatus = 'pending' | 'succeeded' | 'failed';

export interface OutboxDelivery {
  readonly id: string;
  readonly attempts: number;
  readonly body: string;
  readonly notificationUrl: string;
}

export interface OutboxAttempt {
  readonly status: OutboxDeliveryStatus;
  readonly attempts: number;
  readonly nextAttemptAt: Date | null;
  readonly lastStatusCode: number | null;
  readonly lastError: string | null;
  readonly attemptedAt: Date;
}

/** What the webhooks feature may do with the deliveries payments writes. */
export interface WebhookOutbox {
  /** Leases up to `limit` pending deliveries that are due, so no other run picks them up. */
  claimDue(now: Date, leaseUntil: Date, limit: number): Promise<OutboxDelivery[]>;
  /**
   * Stores the outcome of an attempt and releases the lease, but only while the lease taken at
   * `leaseUntil` is still the delivery's. Returns false, writing nothing, when it was lost.
   */
  recordAttempt(id: string, leaseUntil: Date, attempt: OutboxAttempt): Promise<boolean>;
}
