export interface TipStaff {
  readonly id: string;
  readonly displayName: string;
  readonly restaurantId: string;
  readonly restaurantName: string;
}

export interface TipStaffRepository {
  findActiveByPublicCode(publicCode: string): Promise<TipStaff | null>;
}
