import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { StaffController, type StaffUseCases } from './staff.controller.js';
import {
  createStaffBodySchema,
  staffByCodeParamsSchema,
  staffByCodeSchema,
  staffListQuerySchema,
  staffListSchema,
  staffParamsSchema,
  staffSchema,
  updateStaffBodySchema,
} from './staff.schema.js';

export const staffRoutes =
  (useCases: StaffUseCases): FastifyPluginAsync =>
  async (app) => {
    const typed = app.withTypeProvider<ZodTypeProvider>();
    const controller = new StaffController(useCases);

    typed.get(
      '/v1/staff/by-code/:publicCode',
      { schema: { params: staffByCodeParamsSchema, response: { 200: staffByCodeSchema } } },
      (request) => controller.getByCode(request.params),
    );
    typed.get(
      '/v1/admin/staff',
      { schema: { querystring: staffListQuerySchema, response: { 200: staffListSchema } } },
      (request) => controller.list(request.query),
    );
    typed.get(
      '/v1/admin/staff/:id',
      { schema: { params: staffParamsSchema, response: { 200: staffSchema } } },
      (request) => controller.get(request.params),
    );
    typed.post(
      '/v1/admin/staff',
      { schema: { body: createStaffBodySchema, response: { 201: staffSchema } } },
      async (request, reply) => reply.code(201).send(await controller.create(request.body)),
    );
    typed.patch(
      '/v1/admin/staff/:id',
      {
        schema: {
          params: staffParamsSchema,
          body: updateStaffBodySchema,
          response: { 200: staffSchema },
        },
      },
      (request) => controller.update(request.params, request.body),
    );
  };
