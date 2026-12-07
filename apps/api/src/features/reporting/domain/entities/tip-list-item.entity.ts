export const TIP_STATUSES = ['pending', 'approved', 'rejected', 'expired'] as const;
export type TipStatus = (typeof TIP_STATUSES)[number];

export interface TipListItem {
  readonly id: string;
  readonly status: TipStatus;
  readonly amountCents: number;
  readonly currency: string;
  readonly message: string | null;
  readonly payerName: string | null;
  readonly staff: { readonly id: string; readonly displayName: string };
  readonly restaurant: { readonly id: string; readonly name: string };
  readonly providerPaymentId: string | null;
  readonly createdAt: Date;
  readonly paidAt: Date | null;
}
