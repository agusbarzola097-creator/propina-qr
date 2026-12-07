import {
  createRestaurantBodySchema,
  idParamsSchema,
  restaurantListSchema,
  restaurantSchema,
  updateRestaurantBodySchema,
} from '@propina/bff-contract';
import type { FastifyPluginAsync, preParsingAsyncHookHandler } from 'fastify';
import type { ZodTypeProvider } from '../../../core/server/zod-type-provider.js';
import type { RestaurantRepository } from '../domain/restaurant.repository.js';
import { RestaurantsController } from './restaurants.controller.js';

export interface RestaurantsRoutesOptions {
  readonly restaurants: RestaurantRepository;
  readonly guard: preParsingAsyncHookHandler;
}

export const restaurantsRoutes: FastifyPluginAsync<RestaurantsRoutesOptions> = async (
  instance,
  { restaurants, guard },
) => {
  const app = instance.withTypeProvider<ZodTypeProvider>();
  const controller = new RestaurantsController(restaurants);
  app.addHook('preParsing', guard);

  app.get('/', { schema: { response: { 200: restaurantListSchema } } }, () => controller.list());

  app.get(
    '/:id',
    { schema: { params: idParamsSchema, response: { 200: restaurantSchema } } },
    (request) => controller.get(request.params.id),
  );

  app.post(
    '/',
    { schema: { body: createRestaurantBodySchema, response: { 201: restaurantSchema } } },
    async (request, reply) => reply.code(201).send(await controller.create(request.body)),
  );

  app.patch(
    '/:id',
    {
      schema: {
        params: idParamsSchema,
        body: updateRestaurantBodySchema,
        response: { 200: restaurantSchema },
      },
    },
    (request) => controller.update(request.params.id, request.body),
  );
};
