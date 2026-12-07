import type { z } from 'zod';
import type { Restaurant } from '../domain/restaurant.entity.js';
import type { CreateRestaurantUseCase } from '../domain/use-cases/create-restaurant.use-case.js';
import type { GetRestaurantUseCase } from '../domain/use-cases/get-restaurant.use-case.js';
import type { ListRestaurantsUseCase } from '../domain/use-cases/list-restaurants.use-case.js';
import type { UpdateRestaurantUseCase } from '../domain/use-cases/update-restaurant.use-case.js';
import type {
  createRestaurantBodySchema,
  RestaurantResponse,
  updateRestaurantBodySchema,
} from './restaurants.schema.js';

export interface RestaurantUseCases {
  readonly list: ListRestaurantsUseCase;
  readonly get: GetRestaurantUseCase;
  readonly create: CreateRestaurantUseCase;
  readonly update: UpdateRestaurantUseCase;
}

export function toRestaurantResponse(restaurant: Restaurant): RestaurantResponse {
  return {
    id: restaurant.id,
    name: restaurant.name,
    address: restaurant.address,
    createdAt: restaurant.createdAt.toISOString(),
  };
}

export class RestaurantsController {
  constructor(private readonly useCases: RestaurantUseCases) {}

  async list() {
    const { items } = await this.useCases.list.execute();
    return { items: items.map(toRestaurantResponse) };
  }

  async get(params: { id: string }) {
    const { restaurant } = await this.useCases.get.execute({ id: params.id });
    return toRestaurantResponse(restaurant);
  }

  async create(body: z.infer<typeof createRestaurantBodySchema>) {
    const { restaurant } = await this.useCases.create.execute(body);
    return toRestaurantResponse(restaurant);
  }

  async update(params: { id: string }, body: z.infer<typeof updateRestaurantBodySchema>) {
    const { restaurant } = await this.useCases.update.execute({ id: params.id, ...body });
    return toRestaurantResponse(restaurant);
  }
}
