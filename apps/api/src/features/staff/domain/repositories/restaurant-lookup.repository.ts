export interface RestaurantLookup {
  exists(restaurantId: string): Promise<boolean>;
}
