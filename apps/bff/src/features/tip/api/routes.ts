import {
  createTipBodySchema,
  createTipHeadersSchema,
  createTipResponseSchema,
  publicStaffParamsSchema,
  publicStaffSchema,
  tipResultParamsSchema,
  tipResultSchema,
} from '@propina/bff-contract';
import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from '../../../core/server/zod-type-provider.js';
import type { GetTipStaffUseCase } from '../domain/get-tip-staff.use-case.js';
import type { TipRepository } from '../domain/tip.repository.js';
import { TipController } from './tip.controller.js';

export interface TipRoutesOptions {
  readonly tips: TipRepository;
  readonly getTipStaff: GetTipStaffUseCase;
}

const CREATE_TIP_RATE_LIMIT = { max: 10, timeWindow: '1 minute' };

export const tipRoutes: FastifyPluginAsync<TipRoutesOptions> = async (instance, options) => {
  const app = instance.withTypeProvider<ZodTypeProvider>();
  const controller = new TipController(options.tips, options.getTipStaff);

  app.get(
    '/staff/:publicCode',
    { schema: { params: publicStaffParamsSchema, response: { 200: publicStaffSchema } } },
    (request) => controller.getStaff(request.params.publicCode),
  );

  app.post(
    '/tips',
    {
      config: { rateLimit: CREATE_TIP_RATE_LIMIT },
      schema: {
        headers: createTipHeadersSchema,
        body: createTipBodySchema,
        response: { 201: createTipResponseSchema },
      },
    },
    async (request, reply) => {
      const result = await controller.createTip(request.headers['idempotency-key'], request.body);
      return reply.code(201).send(result);
    },
  );

  app.get(
    '/tips/:tipId',
    { schema: { params: tipResultParamsSchema, response: { 200: tipResultSchema } } },
    (request) => controller.getTip(request.params.tipId),
  );
};
