export const FINAL_TIP_STATUSES = ['approved', 'rejected', 'expired'] as const;
export type FinalTipStatus = (typeof FINAL_TIP_STATUSES)[number];
export type TipStatus = 'pending' | FinalTipStatus;

export interface Tip {
  readonly id: string;
  readonly status: TipStatus;
  readonly providerPaymentId: string | null;
  readonly checkoutUrl: string | null;
  readonly requestFingerprint: string;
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
