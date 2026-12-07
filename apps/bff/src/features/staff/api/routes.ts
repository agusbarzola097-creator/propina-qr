import {
  createStaffBodySchema,
  idParamsSchema,
  listStaffQuerySchema,
  qrQuerySchema,
  staffListSchema,
  staffSchema,
  updateStaffBodySchema,
} from '@propina/bff-contract';
import type { FastifyPluginAsync, preParsingAsyncHookHandler } from 'fastify';
import type { ZodTypeProvider } from '../../../core/server/zod-type-provider.js';
import { StaffController, type StaffUseCases } from './staff.controller.js';

export interface StaffRoutesOptions extends StaffUseCases {
  readonly guard: preParsingAsyncHookHandler;
}

export const staffRoutes: FastifyPluginAsync<StaffRoutesOptions> = async (
  instance,
  { guard, ...useCases },
) => {
  const app = instance.withTypeProvider<ZodTypeProvider>();
  const controller = new StaffController(useCases);
  app.addHook('preParsing', guard);

  app.get(
    '/',
    { schema: { querystring: listStaffQuerySchema, response: { 200: staffListSchema } } },
    (request) => controller.list(request.query),
  );

  app.get(
    '/:id',
    { schema: { params: idParamsSchema, response: { 200: staffSchema } } },
    (request) => controller.get(request.params.id),
  );

  app.post(
    '/',
    { schema: { body: createStaffBodySchema, response: { 201: staffSchema } } },
    async (request, reply) => reply.code(201).send(await controller.create(request.body)),
  );

  app.patch(
    '/:id',
    {
      schema: {
        params: idParamsSchema,
        body: updateStaffBodySchema,
        response: { 200: staffSchema },
      },
    },
    (request) => controller.update(request.params.id, request.body),
  );

  // The body is an image, so this route has no response schema.
  app.get(
    '/:id/qr',
    { schema: { params: idParamsSchema, querystring: qrQuerySchema } },
    (request, reply) => controller.sendQr({ id: request.params.id, ...request.query }, reply),
  );
};
