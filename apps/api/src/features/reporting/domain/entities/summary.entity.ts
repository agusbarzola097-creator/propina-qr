export interface RestaurantRef {
  readonly id: string;
  readonly name: string;
}

export interface RestaurantTotal {
  readonly restaurant: RestaurantRef;
  readonly totalCents: number;
  readonly approvedCount: number;
}

export interface StaffTotal {
  readonly staff: { readonly id: string; readonly displayName: string; readonly active: boolean };
  readonly restaurant: RestaurantRef;
  readonly totalCents: number;
  readonly approvedCount: number;
}

export interface Summary {
  readonly from: string;
  readonly to: string;
  readonly currency: 'ARS';
  readonly totalCents: number;
  readonly approvedCount: number;
  readonly byRestaurant: readonly RestaurantTotal[];
  readonly byStaff: readonly StaffTotal[];
}
