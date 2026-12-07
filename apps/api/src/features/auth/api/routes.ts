import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { AuthController } from './auth.controller.js';
import { verifyCredentialsBodySchema, verifyCredentialsResponseSchema } from './auth.schema.js';

export const authRoutes =
  (controller: AuthController): FastifyPluginAsync =>
  async (app) => {
    app.withTypeProvider<ZodTypeProvider>().post(
      '/v1/admin/auth/verify',
      {
        schema: {
          body: verifyCredentialsBodySchema,
          response: { 200: verifyCredentialsResponseSchema },
        },
      },
      (request) => controller.verify(request.body),
    );
  };
