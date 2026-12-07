import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { ReportingController, type ReportingUseCases } from './reporting.controller.js';
import {
  summaryQuerySchema,
  summarySchema,
  tipsPageSchema,
  tipsQuerySchema,
} from './reporting.schema.js';

export const reportingRoutes =
  (useCases: ReportingUseCases): FastifyPluginAsync =>
  async (app) => {
    const typed = app.withTypeProvider<ZodTypeProvider>();
    const controller = new ReportingController(useCases);

    typed.get(
      '/v1/admin/tips',
      { schema: { querystring: tipsQuerySchema, response: { 200: tipsPageSchema } } },
      (request) => controller.listTips(request.query),
    );
    typed.get(
      '/v1/admin/summary',
      { schema: { querystring: summaryQuerySchema, response: { 200: summarySchema } } },
      (request) => controller.summary(request.query),
    );
  };
