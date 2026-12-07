import type {
  AttemptRecord,
  DueDelivery,
  WebhookDeliveryRepository,
} from '../domain/repositories/webhook-delivery.repository.js';
import type {
  WebhookRequest,
  WebhookResponse,
  WebhookSender,
} from '../domain/repositories/webhook-sender.repository.js';

export class FakeWebhookDeliveryRepository implements WebhookDeliveryRepository {
  readonly records = new Map<string, AttemptRecord>();

  /** Ids whose lease another run has taken over. */
  readonly leaseLost = new Set<string>();

  constructor(private readonly due: DueDelivery[]) {}

  async claimDue(): Promise<DueDelivery[]> {
    return this.due;
  }

  async recordAttempt(id: string, _leaseUntil: Date, record: AttemptRecord): Promise<boolean> {
    if (this.leaseLost.has(id)) return false;
    this.records.set(id, record);
    return true;
  }
}

export class FakeWebhookSender implements WebhookSender {
  readonly sent: WebhookRequest[] = [];

  constructor(private readonly responses: WebhookResponse[]) {}

  async send(request: WebhookRequest): Promise<WebhookResponse> {
    this.sent.push(request);
    return this.responses.shift() ?? { statusCode: 200 };
  }
}
