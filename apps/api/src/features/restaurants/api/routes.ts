import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { RestaurantsController, type RestaurantUseCases } from './restaurants.controller.js';
import {
  createRestaurantBodySchema,
  restaurantListSchema,
  restaurantParamsSchema,
  restaurantSchema,
  updateRestaurantBodySchema,
} from './restaurants.schema.js';

export const restaurantRoutes =
  (useCases: RestaurantUseCases): FastifyPluginAsync =>
  async (app) => {
    const typed = app.withTypeProvider<ZodTypeProvider>();
    const controller = new RestaurantsController(useCases);

    typed.get(
      '/v1/admin/restaurants',
      { schema: { response: { 200: restaurantListSchema } } },
      () => controller.list(),
    );
    typed.get(
      '/v1/admin/restaurants/:id',
      { schema: { params: restaurantParamsSchema, response: { 200: restaurantSchema } } },
      (request) => controller.get(request.params),
    );
    typed.post(
      '/v1/admin/restaurants',
      { schema: { body: createRestaurantBodySchema, response: { 201: restaurantSchema } } },
      async (request, reply) => reply.code(201).send(await controller.create(request.body)),
    );
    typed.patch(
      '/v1/admin/restaurants/:id',
      {
        schema: {
          params: restaurantParamsSchema,
          body: updateRestaurantBodySchema,
          response: { 200: restaurantSchema },
        },
      },
      (request) => controller.update(request.params, request.body),
    );
  };
