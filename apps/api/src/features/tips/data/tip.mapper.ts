import type { ProviderRequestSnapshot, Tip, TipStatus } from '../domain/tip.entity.js';
import type { tipsTable } from './models/tip.model.js';

export type TipRow = typeof tipsTable.$inferSelect;
export type TipRowFields = Pick<
  TipRow,
  | 'id'
  | 'status'
  | 'providerPaymentId'
  | 'checkoutUrl'
  | 'requestFingerprint'
  | 'providerDescription'
  | 'providerNotificationUrl'
  | 'providerReturnBaseUrl'
>;

// The three columns are written together; a row without them predates the snapshot.
function toProviderRequest(row: TipRowFields): ProviderRequestSnapshot | null {
  const { providerDescription, providerNotificationUrl, providerReturnBaseUrl } = row;
  if (providerDescription === null || providerNotificationUrl === null) return null;
  if (providerReturnBaseUrl === null) return null;
  return {
    description: providerDescription,
    notificationUrl: providerNotificationUrl,
    returnBaseUrl: providerReturnBaseUrl,
  };
}

export function toTip(row: TipRowFields): Tip {
  return {
    id: row.id,
    status: row.status as TipStatus,
    providerPaymentId: row.providerPaymentId,
    checkoutUrl: row.checkoutUrl,
    requestFingerprint: row.requestFingerprint,
    providerRequest: toProviderRequest(row),
  };
}

export const tipSelection = (table: typeof tipsTable) => ({
  id: table.id,
  status: table.status,
  providerPaymentId: table.providerPaymentId,
  checkoutUrl: table.checkoutUrl,
  requestFingerprint: table.requestFingerprint,
  providerDescription: table.providerDescription,
  providerNotificationUrl: table.providerNotificationUrl,
  providerReturnBaseUrl: table.providerReturnBaseUrl,
});
