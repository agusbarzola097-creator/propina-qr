import type { z } from 'zod';
import type { CreateStaffUseCase } from '../domain/use-cases/create-staff.use-case.js';
import type { GetStaffByCodeUseCase } from '../domain/use-cases/get-staff-by-code.use-case.js';
import type { GetStaffUseCase } from '../domain/use-cases/get-staff.use-case.js';
import type { ListStaffUseCase } from '../domain/use-cases/list-staff.use-case.js';
import type { UpdateStaffUseCase } from '../domain/use-cases/update-staff.use-case.js';
import type { Staff } from '../domain/staff.entity.js';
import {
  TIP_AMOUNT_LIMITS,
  TIP_CURRENCY,
} from '../domain/reference/tip-amount-limits.reference.js';
import type {
  createStaffBodySchema,
  staffByCodeSchema,
  staffListQuerySchema,
  staffSchema,
  updateStaffBodySchema,
} from './staff.schema.js';

export interface StaffUseCases {
  readonly list: ListStaffUseCase;
  readonly get: GetStaffUseCase;
  readonly getByCode: GetStaffByCodeUseCase;
  readonly create: CreateStaffUseCase;
  readonly update: UpdateStaffUseCase;
}

export function toStaffResponse(staff: Staff): z.infer<typeof staffSchema> {
  return {
    id: staff.id,
    displayName: staff.displayName,
    avatarUrl: staff.avatarUrl,
    active: staff.active,
    publicCode: staff.publicCode,
    restaurant: { id: staff.restaurant.id, name: staff.restaurant.name },
    createdAt: staff.createdAt.toISOString(),
  };
}

export class StaffController {
  constructor(private readonly useCases: StaffUseCases) {}

  async list(query: z.infer<typeof staffListQuerySchema>) {
    const { items } = await this.useCases.list.execute(query);
    return { items: items.map(toStaffResponse) };
  }

  async get(params: { id: string }) {
    const { staff } = await this.useCases.get.execute({ id: params.id });
    return toStaffResponse(staff);
  }

  async getByCode(params: { publicCode: string }): Promise<z.infer<typeof staffByCodeSchema>> {
    const { staff } = await this.useCases.getByCode.execute({ publicCode: params.publicCode });
    return {
      publicCode: staff.publicCode,
      displayName: staff.displayName,
      avatarUrl: staff.avatarUrl,
      restaurant: { name: staff.restaurant.name },
      currency: TIP_CURRENCY,
      amount: {
        minCents: TIP_AMOUNT_LIMITS.minCents,
        maxCents: TIP_AMOUNT_LIMITS.maxCents,
        suggestedCents: [...TIP_AMOUNT_LIMITS.suggestedCents],
      },
    };
  }

  async create(body: z.infer<typeof createStaffBodySchema>) {
    const { staff } = await this.useCases.create.execute(body);
    return toStaffResponse(staff);
  }

  async update(params: { id: string }, body: z.infer<typeof updateStaffBodySchema>) {
    const { staff } = await this.useCases.update.execute({ id: params.id, ...body });
    return toStaffResponse(staff);
  }
}
