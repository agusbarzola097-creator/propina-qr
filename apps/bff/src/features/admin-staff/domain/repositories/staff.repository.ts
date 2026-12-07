import type {
  CreateStaffBody,
  ListStaffQuery,
  Staff,
  UpdateStaffBody,
} from '@propina/bff-contract';

/** The api's staff answer: the public shape minus the fields the bff derives (initials, tipUrl). */
export type ApiStaff = Omit<Staff, 'initials' | 'tipUrl'>;

export interface StaffRepository {
  list(query: ListStaffQuery): Promise<ApiStaff[]>;
  get(id: string): Promise<ApiStaff>;
  create(body: CreateStaffBody): Promise<ApiStaff>;
  update(id: string, body: UpdateStaffBody): Promise<ApiStaff>;
}
