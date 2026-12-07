import type { Tip, TipStatus } from '../domain/tip.entity.js';
import type { tipsTable } from './models/tip.model.js';

export type TipRow = typeof tipsTable.$inferSelect;
export type TipRowFields = Pick<
  TipRow,
  'id' | 'status' | 'providerPaymentId' | 'checkoutUrl' | 'requestFingerprint'
>;

export function toTip(row: TipRowFields): Tip {
  return {
    id: row.id,
    status: row.status as TipStatus,
    providerPaymentId: row.providerPaymentId,
    checkoutUrl: row.checkoutUrl,
    requestFingerprint: row.requestFingerprint,
  };
}

export const tipSelection = (table: typeof tipsTable) => ({
  id: table.id,
  status: table.status,
  providerPaymentId: table.providerPaymentId,
  checkoutUrl: table.checkoutUrl,
  requestFingerprint: table.requestFingerprint,
});
