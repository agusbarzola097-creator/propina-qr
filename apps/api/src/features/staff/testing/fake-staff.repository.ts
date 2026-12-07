import { randomUUID } from 'node:crypto';
import type { Staff } from '../domain/staff.entity.js';
import type {
  NewStaff,
  StaffChanges,
  StaffFilter,
  StaffRepository,
} from '../domain/repositories/staff.repository.js';

export class FakeStaffRepository implements StaffRepository {
  readonly items = new Map<string, Staff>();

  constructor(private readonly restaurantNames: ReadonlyMap<string, string> = new Map()) {}

  async listByName(filter: StaffFilter): Promise<Staff[]> {
    return [...this.items.values()]
      .filter((s) => filter.restaurantId === undefined || s.restaurant.id === filter.restaurantId)
      .filter((s) => filter.active === undefined || s.active === filter.active)
      .sort((a, b) => a.displayName.localeCompare(b.displayName));
  }

  async findById(id: string): Promise<Staff | null> {
    return this.items.get(id) ?? null;
  }

  async findActiveByPublicCode(publicCode: string): Promise<Staff | null> {
    const found = [...this.items.values()].find((s) => s.publicCode === publicCode && s.active);
    return found ?? null;
  }

  async insert(staff: NewStaff): Promise<Staff | null> {
    if ([...this.items.values()].some((s) => s.publicCode === staff.publicCode)) return null;
    const created: Staff = {
      id: randomUUID(),
      restaurant: this.restaurant(staff.restaurantId),
      displayName: staff.displayName,
      avatarUrl: staff.avatarUrl,
      publicCode: staff.publicCode,
      active: true,
      createdAt: new Date(),
    };
    this.items.set(created.id, created);
    return created;
  }

  async update(id: string, changes: StaffChanges): Promise<Staff | null> {
    const current = this.items.get(id);
    if (!current) return null;
    const { restaurantId, ...rest } = changes;
    const updated: Staff = {
      ...current,
      ...rest,
      restaurant: restaurantId ? this.restaurant(restaurantId) : current.restaurant,
    };
    this.items.set(id, updated);
    return updated;
  }

  private restaurant(id: string) {
    return { id, name: this.restaurantNames.get(id) ?? 'Restaurant' };
  }
}
