import {
  staffSchema,
  type CreateStaffBody,
  type ListStaffQuery,
  type UpdateStaffBody,
} from '@propina/bff-contract';
import { z } from 'zod';
import type { UpstreamClient } from '../../../../core/http/upstream-client.js';
import type { ApiStaff, StaffRepository } from '../../domain/repositories/staff.repository.js';

const BASE_PATH = '/v1/admin/staff';
const apiStaffSchema = staffSchema.omit({ initials: true, tipUrl: true });
const apiStaffListSchema = z.object({ items: z.array(apiStaffSchema) });

export class HttpStaffClient implements StaffRepository {
  constructor(private readonly upstream: UpstreamClient) {}

  async list(query: ListStaffQuery): Promise<ApiStaff[]> {
    const body = await this.upstream.json({ method: 'GET', path: BASE_PATH, query });
    return apiStaffListSchema.parse(body).items;
  }

  async get(id: string): Promise<ApiStaff> {
    return apiStaffSchema.parse(
      await this.upstream.json({ method: 'GET', path: `${BASE_PATH}/${id}` }),
    );
  }

  async create(body: CreateStaffBody): Promise<ApiStaff> {
    return apiStaffSchema.parse(
      await this.upstream.json({ method: 'POST', path: BASE_PATH, body }),
    );
  }

  async update(id: string, body: UpdateStaffBody): Promise<ApiStaff> {
    return apiStaffSchema.parse(
      await this.upstream.json({ method: 'PATCH', path: `${BASE_PATH}/${id}`, body }),
    );
  }
}
