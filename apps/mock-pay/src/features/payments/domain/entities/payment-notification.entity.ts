import { randomUUID } from 'node:crypto';
import type { FinalPaymentStatus, Payment } from './payment.entity.js';
import { generateEventId } from '../value-objects/prefixed-id.value-object.js';

export const PAYMENT_UPDATED = 'payment.updated';

export interface WebhookPolicy {
  readonly duplicate: boolean;
  readonly delaySeconds: number;
}

export interface PaymentNotification {
  readonly event: {
    readonly id: string;
    readonly type: typeof PAYMENT_UPDATED;
    readonly body: string;
    readonly createdAt: Date;
  };
  readonly deliveries: readonly { readonly id: string; readonly nextAttemptAt: Date }[];
}

// The key order is part of the contract: retries and duplicates send these exact bytes.
function eventBody(eventId: string, payment: Payment, status: FinalPaymentStatus): string {
  return JSON.stringify({
    id: eventId,
    type: PAYMENT_UPDATED,
    data: {
      payment_id: payment.id,
      status,
      external_reference: payment.externalReference,
    },
  });
}

export function buildPaymentNotification(
  payment: Payment,
  status: FinalPaymentStatus,
  policy: WebhookPolicy,
  now: Date,
): PaymentNotification {
  const eventId = generateEventId();
  const firstAttempt = new Date(now.getTime() + policy.delaySeconds * 1000);
  const copies = policy.duplicate ? 2 : 1;
  return {
    event: {
      id: eventId,
      type: PAYMENT_UPDATED,
      body: eventBody(eventId, payment, status),
      createdAt: now,
    },
    deliveries: Array.from({ length: copies }, () => ({
      id: randomUUID(),
      nextAttemptAt: firstAttempt,
    })),
  };
}
