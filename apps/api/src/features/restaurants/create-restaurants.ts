import type { FastifyPluginAsync } from 'fastify';
import type { Database } from '../../core/database/database.js';
import { restaurantRoutes } from './api/routes.js';
import { PgRestaurantRepository } from './data/pg-restaurant.repository.js';
import { CreateRestaurantUseCase } from './domain/use-cases/create-restaurant.use-case.js';
import { GetRestaurantUseCase } from './domain/use-cases/get-restaurant.use-case.js';
import { ListRestaurantsUseCase } from './domain/use-cases/list-restaurants.use-case.js';
import { UpdateRestaurantUseCase } from './domain/use-cases/update-restaurant.use-case.js';

export interface RestaurantsDependencies {
  readonly db: Database;
}

export function createRestaurants({ db }: RestaurantsDependencies): FastifyPluginAsync {
  const repository = new PgRestaurantRepository(db);
  return restaurantRoutes({
    list: new ListRestaurantsUseCase(repository),
    get: new GetRestaurantUseCase(repository),
    create: new CreateRestaurantUseCase(repository),
    update: new UpdateRestaurantUseCase(repository),
  });
}
