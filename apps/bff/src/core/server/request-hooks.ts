import type { FastifyInstance } from 'fastify';
import { requestContext } from '../http/request-context.js';

const ADMIN_PREFIX = '/admin';

export function registerRequestHooks(app: FastifyInstance): void {
  app.addHook('onRequest', (request, _reply, done) => {
    requestContext.run({ requestId: request.id }, done);
  });
  app.addHook('onSend', async (request, reply) => {
    // The matched route, not the raw URL: the router decodes %61dmin into /admin.
    if (request.routeOptions.url?.startsWith(ADMIN_PREFIX))
      reply.header('cache-control', 'no-store');
  });
}
