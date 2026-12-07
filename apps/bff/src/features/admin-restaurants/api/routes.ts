import {
  createRestaurantBodySchema,
  idParamsSchema,
  restaurantListSchema,
  restaurantSchema,
  updateRestaurantBodySchema,
} from '@propina/bff-contract';
import type { FastifyPluginAsync } from 'fastify';
import { requireSession } from '../../../core/auth/require-session.js';
import type { ZodTypeProvider } from '../../../core/server/zod-type-provider.js';
import type { RestaurantRepository } from '../domain/restaurant.repository.js';

export interface AdminRestaurantsRoutesOptions {
  readonly restaurants: RestaurantRepository;
}

export const adminRestaurantsRoutes: FastifyPluginAsync<AdminRestaurantsRoutesOptions> = async (
  instance,
  { restaurants },
) => {
  const app = instance.withTypeProvider<ZodTypeProvider>();
  app.addHook('preValidation', requireSession);

  app.get('/', { schema: { response: { 200: restaurantListSchema } } }, async () => ({
    items: await restaurants.list(),
  }));

  app.get(
    '/:id',
    { schema: { params: idParamsSchema, response: { 200: restaurantSchema } } },
    (request) => restaurants.get(request.params.id),
  );

  app.post(
    '/',
    { schema: { body: createRestaurantBodySchema, response: { 201: restaurantSchema } } },
    async (request, reply) => reply.code(201).send(await restaurants.create(request.body)),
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
    (request) => restaurants.update(request.params.id, request.body),
  );
};
