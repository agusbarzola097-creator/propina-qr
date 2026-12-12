export const FINAL_TIP_STATUSES = ['approved', 'rejected', 'expired'] as const;
export type FinalTipStatus = (typeof FINAL_TIP_STATUSES)[number];
export type TipStatus = 'pending' | FinalTipStatus;

/**
 * What the first attempt sent to the provider. A retry resends it unchanged, because the
 * provider fingerprints these fields per idempotency key. The return URL is rebuilt from its
 * base and the tip id, which never change.
 */
export interface ProviderRequestSnapshot {
  readonly description: string;
  readonly notificationUrl: string;
  readonly returnBaseUrl: string;
}

export interface Tip {
  readonly id: string;
  readonly status: TipStatus;
  readonly providerPaymentId: string | null;
  readonly checkoutUrl: string | null;
  readonly requestFingerprint: string;
  /** Null on a tip created before the snapshot existed. */
  readonly providerRequest: ProviderRequestSnapshot | null;
}

export interface TipTransition {
  readonly status: FinalTipStatus;
  /** Set only on approval: the moment the api registers it. */
  readonly paidAt: Date | null;
}

export function isFinalTipStatus(status: string): status is FinalTipStatus {
  return (FINAL_TIP_STATUSES as readonly string[]).includes(status);
}

// Only a pending tip moves, and only to a final state; a final state never changes again.
export function decideTransition(
  tip: Pick<Tip, 'status'>,
  outcome: FinalTipStatus,
  now: Date,
): TipTransition | null {
  if (tip.status !== 'pending') return null;
  return { status: outcome, paidAt: outcome === 'approved' ? now : null };
}
