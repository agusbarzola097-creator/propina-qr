import type { Clock } from '../../core/clock/clock.js';
import type { WebhookOutbox } from '../payments/domain/repositories/webhook-outbox.repository.js';
import { FetchWebhookClient } from './data/fetch-webhook.client.js';
import { OutboxWebhookDeliveryRepository } from './data/outbox-webhook-delivery.repository.js';
import { DispatchWebhooksUseCase } from './domain/dispatch-webhooks.use-case.js';
import type { WebhookSender } from './domain/repositories/webhook-sender.repository.js';

export interface WebhooksDeps {
  readonly outbox: WebhookOutbox;
  readonly clock: Clock;
  readonly secret: string;
  readonly sender?: WebhookSender;
}

export interface Webhooks {
  readonly dispatchWebhooks: DispatchWebhooksUseCase;
}

export function createWebhooks(deps: WebhooksDeps): Webhooks {
  return {
    dispatchWebhooks: new DispatchWebhooksUseCase(
      new OutboxWebhookDeliveryRepository(deps.outbox),
      deps.sender ?? new FetchWebhookClient(),
      deps.secret,
      deps.clock,
    ),
  };
}
