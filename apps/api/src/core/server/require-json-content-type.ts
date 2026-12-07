import type { FastifyInstance } from 'fastify';
import { UnsupportedMediaTypeError } from '../errors/app-error.js';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH']);
const JSON_CONTENT_TYPE = /^application\/json\s*(;|$)/i;

// Fastify also parses text/plain on its own, so a body of another type would reach
// validation and answer 400; the contract says 415.
export function requireJsonContentType(app: FastifyInstance): void {
  app.addHook('onRequest', async (request) => {
    if (!MUTATING_METHODS.has(request.method)) return;
    const contentType = request.headers['content-type'];
    if (contentType === undefined) return;
    if (!JSON_CONTENT_TYPE.test(contentType)) throw new UnsupportedMediaTypeError();
  });
}
