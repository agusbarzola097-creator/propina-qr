import type {
  CreateRestaurantBody,
  Restaurant,
  UpdateRestaurantBody,
} from '@propina/bff-contract';

export interface RestaurantRepository {
  list(): Promise<Restaurant[]>;
  get(id: string): Promise<Restaurant>;
  create(body: CreateRestaurantBody): Promise<Restaurant>;
  update(id: string, body: UpdateRestaurantBody): Promise<Restaurant>;
}
