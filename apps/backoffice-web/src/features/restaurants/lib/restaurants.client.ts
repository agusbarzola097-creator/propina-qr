import {
  restaurantSchema,
  type CreateRestaurantBody,
  type Restaurant,
  type UpdateRestaurantBody,
} from '@propina/bff-contract';
import { bffMutate } from '@/shared/bff/client';

export function createRestaurant(body: CreateRestaurantBody): Promise<Restaurant> {
  return bffMutate('POST', '/admin/restaurants', body, restaurantSchema);
}

export function updateRestaurant(id: string, body: UpdateRestaurantBody): Promise<Restaurant> {
  return bffMutate('PATCH', `/admin/restaurants/${encodeURIComponent(id)}`, body, restaurantSchema);
}
