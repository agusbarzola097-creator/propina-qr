import { isSuccessStatus, planAfterAttempt } from './delivery-retry.entity.js';
import type { DueDelivery, WebhookDeliveryRepository } from './webhook-delivery.repository.js';
import type { WebhookSender } from './webhook-sender.repository.js';
import { signBody } from './webhook-signature.value-object.js';

const LEASE_SECONDS = 30;
const BATCH_SIZE = 20;

export interface DispatchWebhooksOutput {
  readonly attempted: number;
}

export class DispatchWebhooksUseCase {
  constructor(
    private readonly deliveries: WebhookDeliveryRepository,
    private readonly sender: WebhookSender,
    private readonly secret: string,
    private readonly now: () => Date,
  ) {}

  async execute(): Promise<DispatchWebhooksOutput> {
    const startedAt = this.now();
    const leaseUntil = new Date(startedAt.getTime() + LEASE_SECONDS * 1000);
    const due = await this.deliveries.claimDue(startedAt, leaseUntil, BATCH_SIZE);

    const results = await Promise.allSettled(due.map((delivery) => this.attempt(delivery)));
    const failures = results.filter((result) => result.status === 'rejected');
    if (failures.length > 0) {
      // Their lease expires and the delivery is claimed again.
      throw new AggregateError(
        failures.map((failure) => failure.reason),
        `${failures.length} webhook attempts could not be recorded`,
      );
    }
    return { attempted: due.length };
  }

  private async attempt(delivery: DueDelivery): Promise<void> {
    const response = await this.sender.send({
      url: delivery.notificationUrl,
      body: delivery.body,
      signature: signBody(this.secret, delivery.body),
    });
    const attemptedAt = this.now();
    const attempts = delivery.attempts + 1;
    const plan = planAfterAttempt(attempts, isSuccessStatus(response.statusCode), attemptedAt);
    await this.deliveries.recordAttempt(delivery.id, {
      ...plan,
      attempts,
      lastStatusCode: response.statusCode ?? null,
      lastError: response.error ?? null,
      attemptedAt,
    });
  }
}
