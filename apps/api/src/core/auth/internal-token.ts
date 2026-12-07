import { createHash, timingSafeEqual } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { UnauthorizedError } from '../errors/app-error.js';

const TOKEN_HEADER = 'x-internal-token';
const ACTOR_HEADER = 'x-actor-id';
const MAX_ACTOR_ID_LENGTH = 100;

// Hashing both sides gives equal-length buffers, so the comparison is constant-time
// regardless of the supplied token's length.
function digest(value: string): Buffer {
  return createHash('sha256').update(value).digest();
}

export function tokensMatch(expected: string, provided: string | undefined): boolean {
  if (provided === undefined) return false;
  return timingSafeEqual(digest(expected), digest(provided));
}

export interface InternalTokenOptions {
  readonly token: string;
  readonly publicRoutes: readonly string[];
}

// Registered on the root instance before any feature, so every route inherits it.
export function requireInternalToken(app: FastifyInstance, options: InternalTokenOptions): void {
  app.addHook('onRequest', async (request) => {
    const route = request.routeOptions.url;
    if (route !== undefined && options.publicRoutes.includes(route)) return;

    const provided = request.headers[TOKEN_HEADER];
    if (typeof provided !== 'string' || !tokensMatch(options.token, provided)) {
      throw new UnauthorizedError('UNAUTHORIZED_CALLER', 'Missing or invalid internal token');
    }

    const actor = request.headers[ACTOR_HEADER];
    if (typeof actor === 'string' && actor.length <= MAX_ACTOR_ID_LENGTH) {
      request.log = request.log.child({ actorId: actor });
    }
  });
}
