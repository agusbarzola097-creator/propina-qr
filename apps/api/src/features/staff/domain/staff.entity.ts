export interface StaffRestaurant {
  readonly id: string;
  readonly name: string;
}

export interface Staff {
  readonly id: string;
  readonly restaurant: StaffRestaurant;
  readonly displayName: string;
  readonly avatarUrl: string | null;
  readonly publicCode: string;
  readonly active: boolean;
  readonly createdAt: Date;
}
