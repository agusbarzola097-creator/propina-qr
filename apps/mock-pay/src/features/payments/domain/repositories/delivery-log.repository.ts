export interface DeliveryActivity {
  readonly eventId: string;
  readonly paymentId: string;
  /** The payment status the event announced. */
  readonly notifiedStatus: string;
  readonly status: string;
  readonly attempts: number;
  readonly lastResult: string | null;
  readonly lastAttemptAt: Date | null;
  readonly nextAttemptAt: Date | null;
}

export interface DeliveryLog {
  /** The most recently created deliveries with their event, newest first. */
  listRecent(limit: number): Promise<DeliveryActivity[]>;
}
