import type { FastifyInstance } from 'fastify';
import { requestContext } from '../http/request-context.js';

const ADMIN_PREFIX = '/admin';

export function registerRequestHooks(app: FastifyInstance): void {
  app.addHook('onRequest', (request, _reply, done) => {
    requestContext.run({ requestId: request.id }, done);
  });
  app.addHook('onSend', async (request, reply) => {
    if (request.url.startsWith(ADMIN_PREFIX)) reply.header('cache-control', 'no-store');
  });
}
