import { SESSION_COOKIE_NAME } from '@propina/bff-contract';
import type { FastifyRequest, preParsingAsyncHookHandler } from 'fastify';
import { UnauthenticatedError } from '../errors/app-error.js';
import { setActor } from '../http/request-context.js';
import { decodeSession, type Session } from './session.js';

declare module 'fastify' {
  interface FastifyRequest {
    session?: Session;
  }
}

/**
 * Guard for every /admin route that needs a session, run as preParsing (after the rate limit, which
 * runs on request) so an anonymous caller is refused before its body is read. No network call.
 */
export const requireAdmin =
  (maxSessionTtlSeconds: number): preParsingAsyncHookHandler =>
  async (request: FastifyRequest) => {
    const signed = request.cookies[SESSION_COOKIE_NAME];
    const unsigned = signed ? request.unsignCookie(signed) : undefined;
    const session =
      unsigned?.valid && unsigned.value
        ? decodeSession(unsigned.value, maxSessionTtlSeconds)
        : undefined;
    if (!session) throw new UnauthenticatedError();
    request.session = session;
    setActor(session.sub);
  };
