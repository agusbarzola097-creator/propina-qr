import { adminResponseSchema, loginBodySchema } from '@propina/bff-contract';
import type { FastifyPluginAsync } from 'fastify';
import { requireSession } from '../../../core/auth/require-session.js';
import { UnauthenticatedError } from '../../../core/errors/app-error.js';
import type { ZodTypeProvider } from '../../../core/server/zod-type-provider.js';
import type { AdminCredentialsRepository } from '../domain/admin-credentials.repository.js';
import { AdminAuthController, type SessionCookieSettings } from './admin-auth.controller.js';

export interface AdminAuthRoutesOptions {
  readonly credentials: AdminCredentialsRepository;
  readonly cookie: SessionCookieSettings;
}

const LOGIN_RATE_LIMIT = { max: 5, timeWindow: '1 minute' };

export const adminAuthRoutes: FastifyPluginAsync<AdminAuthRoutesOptions> = async (
  instance,
  options,
) => {
  const app = instance.withTypeProvider<ZodTypeProvider>();
  const controller = new AdminAuthController(options.credentials, options.cookie);

  app.post(
    '/login',
    {
      config: { rateLimit: LOGIN_RATE_LIMIT },
      schema: { body: loginBodySchema, response: { 200: adminResponseSchema } },
    },
    (request, reply) => controller.login(request.body, reply),
  );

  app.get(
    '/me',
    { preValidation: requireSession, schema: { response: { 200: adminResponseSchema } } },
    (request) => {
      if (!request.session) throw new UnauthenticatedError();
      return controller.me(request.session);
    },
  );

  // Logout takes no body, so a client that still sends a JSON content type must not get a 400.
  await app.register(async (logoutScope) => {
    logoutScope.addContentTypeParser('application/json', (_request, _payload, done) => {
      done(null, undefined);
    });
    logoutScope.post('/logout', (_request, reply) => {
      controller.logout(reply);
      return reply.code(204).send();
    });
  });
};
