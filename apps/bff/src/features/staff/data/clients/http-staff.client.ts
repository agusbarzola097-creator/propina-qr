import { staffSchema } from '@propina/bff-contract';
import { z } from 'zod';
import type { UpstreamClient } from '../../../../core/http/upstream-client.js';
import type {
  NewStaff,
  StaffChanges,
  StaffFilter,
  StaffRepository,
} from '../../domain/repositories/staff.repository.js';
import type { Staff } from '../../domain/staff.entity.js';

const BASE_PATH = '/v1/admin/staff';
const apiStaffSchema = staffSchema.omit({ initials: true, tipUrl: true });
const apiStaffListSchema = z.object({ items: z.array(apiStaffSchema) });

export class HttpStaffClient implements StaffRepository {
  constructor(private readonly upstream: UpstreamClient) {}

  async list(filter: StaffFilter): Promise<Staff[]> {
    const body = await this.upstream.json({ method: 'GET', path: BASE_PATH, query: { ...filter } });
    return apiStaffListSchema.parse(body).items;
  }

  async get(id: string): Promise<Staff> {
    return apiStaffSchema.parse(
      await this.upstream.json({ method: 'GET', path: `${BASE_PATH}/${id}` }),
    );
  }

  async create(body: NewStaff): Promise<Staff> {
    return apiStaffSchema.parse(
      await this.upstream.json({ method: 'POST', path: BASE_PATH, body }),
    );
  }

  async update(id: string, body: StaffChanges): Promise<Staff> {
    return apiStaffSchema.parse(
      await this.upstream.json({ method: 'PATCH', path: `${BASE_PATH}/${id}`, body }),
    );
  }
}
