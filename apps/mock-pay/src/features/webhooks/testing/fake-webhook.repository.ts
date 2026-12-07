import type {
  AttemptRecord,
  DueDelivery,
  WebhookDeliveryRepository,
} from '../domain/webhook-delivery.repository.js';
import type {
  WebhookRequest,
  WebhookResponse,
  WebhookSender,
} from '../domain/webhook-sender.repository.js';

export class FakeWebhookDeliveryRepository implements WebhookDeliveryRepository {
  readonly records = new Map<string, AttemptRecord>();

  constructor(private readonly due: DueDelivery[]) {}

  async claimDue(): Promise<DueDelivery[]> {
    return this.due;
  }

  async recordAttempt(id: string, record: AttemptRecord): Promise<void> {
    this.records.set(id, record);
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
