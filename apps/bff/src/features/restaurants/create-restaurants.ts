import type { FastifyPluginAsync, preParsingAsyncHookHandler } from 'fastify';
import type { UpstreamClient } from '../../core/http/upstream-client.js';
import { restaurantsRoutes } from './api/routes.js';
import { HttpRestaurantClient } from './data/http-restaurant.client.js';

export const createRestaurants =
  (upstream: UpstreamClient, guard: preParsingAsyncHookHandler): FastifyPluginAsync =>
  async (app) => {
    await app.register(restaurantsRoutes, {
      prefix: '/admin/restaurants',
      restaurants: new HttpRestaurantClient(upstream),
      guard,
    });
  };
