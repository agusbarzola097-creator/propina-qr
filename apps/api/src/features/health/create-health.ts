import type { FastifyPluginAsync } from 'fastify';
import { healthRoutes } from './api/routes.js';

export const createHealth = (): FastifyPluginAsync => healthRoutes;
