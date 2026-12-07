import type { FastifyInstance } from 'fastify';
import { mapError } from './map-error.js';

export function registerJsonErrorHandler(app: FastifyInstance): void {
  app.setErrorHandler((error, request, reply) => {
    const mapped = mapError(error);
    if (mapped.status >= 500) request.log.error({ err: error }, 'request failed');
    return reply.status(mapped.status).send({
      error: {
        code: mapped.code,
        message: mapped.message,
        ...(mapped.param ? { param: mapped.param } : {}),
      },
    });
  });
}
