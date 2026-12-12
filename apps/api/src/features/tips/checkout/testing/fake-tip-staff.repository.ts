import type { TipStaff, TipStaffRepository } from '../domain/repositories/tip-staff.repository.js';

export const ANA: TipStaff = {
  id: '11111111-1111-4111-8111-111111111111',
  displayName: 'Ana Pérez',
  restaurantId: '22222222-2222-4222-8222-222222222222',
  restaurantName: 'Bar Central',
};

export class FakeTipStaffRepository implements TipStaffRepository {
  async findActiveByPublicCode(publicCode: string): Promise<TipStaff | null> {
    return publicCode === '7KQ2M9XH4P' ? ANA : null;
  }
}
