import { adminResponseSchema, loginBodySchema } from '@propina/bff-contract';
import type { FastifyPluginAsync, preParsingAsyncHookHandler } from 'fastify';
import type { ZodTypeProvider } from '../../../core/server/zod-type-provider.js';
import type { LoginUseCase } from '../domain/login.use-case.js';
import { AdminSessionController, type SessionCookieSettings } from './admin-session.controller.js';

export interface AdminSessionRoutesOptions {
  readonly login: LoginUseCase;
  readonly cookie: SessionCookieSettings;
  readonly guard: preParsingAsyncHookHandler;
}

const LOGIN_RATE_LIMIT = { max: 5, timeWindow: '1 minute' };

export const adminSessionRoutes: FastifyPluginAsync<AdminSessionRoutesOptions> = async (
  instance,
  { login, cookie, guard },
) => {
  const app = instance.withTypeProvider<ZodTypeProvider>();
  const controller = new AdminSessionController(login, cookie);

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
    { preParsing: guard, schema: { response: { 200: adminResponseSchema } } },
    (request) => controller.me(request.session),
  );

  // Logout takes no body, so a client that still sends a JSON content type must not get a 400.
  await app.register(async (logoutScope) => {
    logoutScope.addContentTypeParser('application/json', (_request, _payload, done) => {
      done(null, undefined);
    });
    logoutScope.post('/logout', (_request, reply) => controller.logout(reply));
  });
};
