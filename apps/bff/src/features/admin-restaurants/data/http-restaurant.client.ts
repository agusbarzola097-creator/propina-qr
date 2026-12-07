import {
  restaurantListSchema,
  restaurantSchema,
  type CreateRestaurantBody,
  type Restaurant,
  type UpdateRestaurantBody,
} from '@propina/bff-contract';
import type { UpstreamClient } from '../../../core/http/upstream-client.js';
import type { RestaurantRepository } from '../domain/restaurant.repository.js';

const BASE_PATH = '/v1/admin/restaurants';

export class HttpRestaurantClient implements RestaurantRepository {
  constructor(private readonly upstream: UpstreamClient) {}

  async list(): Promise<Restaurant[]> {
    const body = await this.upstream.json({ method: 'GET', path: BASE_PATH });
    return restaurantListSchema.parse(body).items;
  }

  async get(id: string): Promise<Restaurant> {
    return restaurantSchema.parse(
      await this.upstream.json({ method: 'GET', path: `${BASE_PATH}/${id}` }),
    );
  }

  async create(body: CreateRestaurantBody): Promise<Restaurant> {
    return restaurantSchema.parse(
      await this.upstream.json({ method: 'POST', path: BASE_PATH, body }),
    );
  }

  async update(id: string, body: UpdateRestaurantBody): Promise<Restaurant> {
    return restaurantSchema.parse(
      await this.upstream.json({ method: 'PATCH', path: `${BASE_PATH}/${id}`, body }),
    );
  }
}
