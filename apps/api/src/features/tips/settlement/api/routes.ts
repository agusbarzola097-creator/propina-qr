import type { FastifyPluginAsync } from 'fastify';
import type { WebhookController } from './webhook.controller.js';

const SIGNATURE_HEADER = 'x-mockpay-signature';
const WEBHOOK_BODY_LIMIT_BYTES = 64 * 1024;

// The HMAC covers the exact bytes mock-pay sent, so this route reads the body as a Buffer.
// The parser is registered inside this plugin's own context and affects no other route.
// The body has no route schema for the same reason: it is validated after the signature.
export const webhookRoutes =
  (controller: WebhookController): FastifyPluginAsync =>
  async (app) => {
    app.addContentTypeParser(
      'application/json',
      { parseAs: 'buffer', bodyLimit: WEBHOOK_BODY_LIMIT_BYTES },
      (_request, body, done) => done(null, body),
    );

    app.post('/webhooks/mock-pay', async (request, reply) => {
      const signature = request.headers[SIGNATURE_HEADER];
      await controller.handle(
        Buffer.isBuffer(request.body) ? request.body : Buffer.alloc(0),
        typeof signature === 'string' ? signature : undefined,
      );
      return reply.code(204).send();
    });
  };
