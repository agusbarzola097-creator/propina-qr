import { restaurantListSchema, restaurantSchema, type Restaurant } from '@propina/bff-contract';
import { bffGet } from '@/shared/bff/server';

export async function listRestaurants(): Promise<Restaurant[]> {
  const { items } = await bffGet('/admin/restaurants', restaurantListSchema);
  return items;
}

export function getRestaurant(id: string): Promise<Restaurant> {
  return bffGet(`/admin/restaurants/${encodeURIComponent(id)}`, restaurantSchema);
}
