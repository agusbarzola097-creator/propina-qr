import type { FastifyPluginAsync } from 'fastify';
import type { UpstreamClient } from '../../core/http/upstream-client.js';
import { adminRestaurantsRoutes } from './api/routes.js';
import { HttpRestaurantClient } from './data/http-restaurant.client.js';

export const createAdminRestaurants =
  (upstream: UpstreamClient): FastifyPluginAsync =>
  async (app) => {
    await app.register(adminRestaurantsRoutes, {
      prefix: '/admin/restaurants',
      restaurants: new HttpRestaurantClient(upstream),
    });
  };
