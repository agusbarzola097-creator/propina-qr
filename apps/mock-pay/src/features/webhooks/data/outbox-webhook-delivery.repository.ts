import type {
  AttemptRecord,
  DueDelivery,
  WebhookDeliveryRepository,
} from '../domain/repositories/webhook-delivery.repository.js';
import type { WebhookOutbox } from '../../payments/domain/repositories/webhook-outbox.repository.js';

// Reaches the deliveries only through the outbox the payments feature exposes.
export class OutboxWebhookDeliveryRepository implements WebhookDeliveryRepository {
  constructor(private readonly outbox: WebhookOutbox) {}

  claimDue(now: Date, leaseUntil: Date, limit: number): Promise<DueDelivery[]> {
    return this.outbox.claimDue(now, leaseUntil, limit);
  }

  recordAttempt(id: string, leaseUntil: Date, record: AttemptRecord): Promise<boolean> {
    return this.outbox.recordAttempt(id, leaseUntil, record);
  }
}
