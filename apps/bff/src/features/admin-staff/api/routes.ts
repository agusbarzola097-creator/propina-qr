import {
  createStaffBodySchema,
  idParamsSchema,
  listStaffQuerySchema,
  qrQuerySchema,
  staffListSchema,
  staffSchema,
  updateStaffBodySchema,
} from '@propina/bff-contract';
import type { FastifyPluginAsync } from 'fastify';
import { requireSession } from '../../../core/auth/require-session.js';
import type { ZodTypeProvider } from '../../../core/server/zod-type-provider.js';
import type { CreateStaffUseCase } from '../domain/use-cases/create-staff.use-case.js';
import type { GetStaffQrUseCase } from '../domain/use-cases/get-staff-qr.use-case.js';
import type { GetStaffUseCase } from '../domain/use-cases/get-staff.use-case.js';
import type { ListStaffUseCase } from '../domain/use-cases/list-staff.use-case.js';
import type { UpdateStaffUseCase } from '../domain/use-cases/update-staff.use-case.js';
import { StaffController } from './staff.controller.js';

export interface AdminStaffRoutesOptions {
  readonly listStaff: ListStaffUseCase;
  readonly getStaff: GetStaffUseCase;
  readonly createStaff: CreateStaffUseCase;
  readonly updateStaff: UpdateStaffUseCase;
  readonly getStaffQr: GetStaffQrUseCase;
}

export const adminStaffRoutes: FastifyPluginAsync<AdminStaffRoutesOptions> = async (
  instance,
  options,
) => {
  const app = instance.withTypeProvider<ZodTypeProvider>();
  const controller = new StaffController(options.getStaffQr);
  app.addHook('onRequest', requireSession);

  app.get(
    '/',
    { schema: { querystring: listStaffQuerySchema, response: { 200: staffListSchema } } },
    (request) => options.listStaff.execute(request.query),
  );

  app.get(
    '/:id',
    { schema: { params: idParamsSchema, response: { 200: staffSchema } } },
    (request) => options.getStaff.execute({ id: request.params.id }),
  );

  app.post(
    '/',
    { schema: { body: createStaffBodySchema, response: { 201: staffSchema } } },
    async (request, reply) => reply.code(201).send(await options.createStaff.execute(request.body)),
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
    (request) => options.updateStaff.execute({ id: request.params.id, changes: request.body }),
  );

  // The body is an image, so this route has no response schema.
  app.get(
    '/:id/qr',
    { schema: { params: idParamsSchema, querystring: qrQuerySchema } },
    (request, reply) =>
      controller.sendQr({ id: request.params.id, ...request.query }, reply),
  );
};
