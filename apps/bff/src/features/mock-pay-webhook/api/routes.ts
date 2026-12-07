import type { FastifyPluginAsync } from 'fastify';
import { UnsupportedMediaTypeError } from '../../../core/errors/app-error.js';
import type { WebhookForwardRepository } from '../domain/webhook-forward.repository.js';

export interface MockPayWebhookRoutesOptions {
  readonly webhook: WebhookForwardRepository;
}

const MAX_BODY_BYTES = 64 * 1024;
const JSON_MEDIA_TYPE = 'application/json';

const isJson = (contentType: string | undefined): contentType is string =>
  contentType?.split(';')[0]?.trim().toLowerCase() === JSON_MEDIA_TYPE;

export const mockPayWebhookRoutes: FastifyPluginAsync<MockPayWebhookRoutesOptions> = async (
  app,
  { webhook },
) => {
  // Scoped to this plugin: the signature covers the exact bytes, so nothing here parses the body.
  app.addContentTypeParser(
    JSON_MEDIA_TYPE,
    { parseAs: 'buffer', bodyLimit: MAX_BODY_BYTES },
    (_request, body, done) => done(null, body),
  );

  // No body schema and no rate limit, on purpose: the api validates after the signature.
  app.post('/mock-pay', { config: { rateLimit: false } }, async (request, reply) => {
    const contentType = request.headers['content-type'];
    if (!isJson(contentType) || !Buffer.isBuffer(request.body)) {
      throw new UnsupportedMediaTypeError();
    }
    const signature = request.headers['x-mockpay-signature'];
    const answer = await webhook.forward({
      body: request.body,
      contentType,
      signature: typeof signature === 'string' ? signature : undefined,
    });
    if (answer.contentType) reply.header('content-type', answer.contentType);
    return reply.code(answer.status).send(answer.body.length > 0 ? answer.body : undefined);
  });
};
