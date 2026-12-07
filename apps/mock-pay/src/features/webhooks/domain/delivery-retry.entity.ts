export const RETRY_DELAYS_SECONDS = [10, 60, 300] as const;
export const MAX_ATTEMPTS = RETRY_DELAYS_SECONDS.length + 1;

export type DeliveryStatus = 'pending' | 'succeeded' | 'failed';

export interface AttemptPlan {
  readonly status: DeliveryStatus;
  /** Null once the delivery is settled, either way. */
  readonly nextAttemptAt: Date | null;
}

export function isSuccessStatus(statusCode: number | undefined): boolean {
  return statusCode !== undefined && statusCode >= 200 && statusCode < 300;
}

// What happens to a delivery after its `attemptsMade`-th attempt finished at `now`.
export function planAfterAttempt(attemptsMade: number, succeeded: boolean, now: Date): AttemptPlan {
  if (succeeded) return { status: 'succeeded', nextAttemptAt: null };
  const delaySeconds = RETRY_DELAYS_SECONDS[attemptsMade - 1];
  if (delaySeconds === undefined) return { status: 'failed', nextAttemptAt: null };
  return { status: 'pending', nextAttemptAt: new Date(now.getTime() + delaySeconds * 1000) };
}
