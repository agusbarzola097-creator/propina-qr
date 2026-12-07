import { SESSION_COOKIE_NAME } from '@propina/bff-contract';
import type { FastifyRequest } from 'fastify';
import { UnauthenticatedError } from '../errors/app-error.js';
import { setActor } from '../http/request-context.js';
import { decodeSession, type Session } from './session.js';

declare module 'fastify' {
  interface FastifyRequest {
    session?: Session;
  }
}

/** preValidation hook (after the rate limit, which runs on request) for every /admin route that needs a session. Makes no network call. */
export async function requireSession(request: FastifyRequest): Promise<void> {
  const signed = request.cookies[SESSION_COOKIE_NAME];
  const unsigned = signed ? request.unsignCookie(signed) : undefined;
  const session = unsigned?.valid && unsigned.value ? decodeSession(unsigned.value) : undefined;
  if (!session) throw new UnauthenticatedError();
  request.session = session;
  setActor(session.sub);
}
