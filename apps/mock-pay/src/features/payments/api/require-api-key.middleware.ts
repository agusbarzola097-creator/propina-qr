import type { FastifyRequest } from 'fastify';
import { safeEqual } from '../../../core/auth/safe-equal.js';
import { UnauthorizedError } from '../../../core/errors/app-error.js';

const BEARER_PREFIX = 'Bearer ';

export function requireApiKey(apiKey: string) {
  return async (request: FastifyRequest): Promise<void> => {
    const header = request.headers.authorization;
    const presented = header?.startsWith(BEARER_PREFIX) ? header.slice(BEARER_PREFIX.length) : '';
    if (!presented || !safeEqual(presented, apiKey)) throw new UnauthorizedError();
  };
}
