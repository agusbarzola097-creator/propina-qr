import type { FastifyPluginAsync } from 'fastify';
import type { WebhookForwardRepository } from '../domain/webhook-forward.repository.js';
import { MockPayWebhookController } from './mock-pay-webhook.controller.js';

export interface MockPayWebhookRoutesOptions {
  readonly webhook: WebhookForwardRepository;
}

const MAX_BODY_BYTES = 64 * 1024;
const JSON_MEDIA_TYPE = 'application/json';

export const mockPayWebhookRoutes: FastifyPluginAsync<MockPayWebhookRoutesOptions> = async (
  app,
  { webhook },
) => {
  const controller = new MockPayWebhookController(webhook);

  // Scoped to this plugin: the signature covers the exact bytes, so nothing here parses the body.
  app.addContentTypeParser(
    JSON_MEDIA_TYPE,
    { parseAs: 'buffer', bodyLimit: MAX_BODY_BYTES },
    (_request, body, done) => done(null, body),
  );

  // No body schema and no rate limit, on purpose: the api validates after the signature.
  app.post('/mock-pay', { config: { rateLimit: false } }, (request, reply) =>
    controller.relay(request, reply),
  );
};
