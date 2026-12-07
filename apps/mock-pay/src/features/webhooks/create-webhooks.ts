import type { Clock } from '../../core/clock/clock.js';
import type { Database } from '../../core/database/database.js';
import { FetchWebhookClient } from './data/fetch-webhook.client.js';
import { DrizzleWebhookDeliveryRepository } from './data/drizzle-webhook-delivery.repository.js';
import { DispatchWebhooksUseCase } from './domain/dispatch-webhooks.use-case.js';
import type { WebhookSender } from './domain/webhook-sender.repository.js';

export interface WebhooksDeps {
  readonly db: Database;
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
      new DrizzleWebhookDeliveryRepository(deps.db),
      deps.sender ?? new FetchWebhookClient(),
      deps.secret,
      deps.clock,
    ),
  };
}
