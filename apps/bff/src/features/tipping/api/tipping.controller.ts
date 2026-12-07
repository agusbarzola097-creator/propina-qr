import {
  publicCodeSchema,
  type CreateTipBody,
  type CreateTipResponse,
  type PublicStaff,
  type TipResult,
} from '@propina/bff-contract';
import { NotFoundError } from '../../../core/errors/app-error.js';
import type { GetTipStaffUseCase } from '../domain/get-tip-staff.use-case.js';
import type { TipRepository } from '../domain/tip.repository.js';

/** A malformed code cannot exist: it answers like an unknown one, before the api is called. */
function parsePublicCode(raw: string): string {
  const parsed = publicCodeSchema.safeParse(raw);
  if (!parsed.success) throw new NotFoundError('STAFF_NOT_FOUND', 'Staff not found');
  return parsed.data;
}

export class TippingController {
  constructor(
    private readonly tips: TipRepository,
    private readonly getTipStaff: GetTipStaffUseCase,
  ) {}

  async getStaff(publicCode: string): Promise<PublicStaff> {
    const staff = await this.getTipStaff.execute({ publicCode: parsePublicCode(publicCode) });
    return {
      ...staff,
      amount: { ...staff.amount, suggestedCents: [...staff.amount.suggestedCents] },
    };
  }

  createTip(idempotencyKey: string, body: CreateTipBody): Promise<CreateTipResponse> {
    return this.tips.createTip({
      idempotencyKey,
      body: { ...body, publicCode: parsePublicCode(body.publicCode) },
    });
  }

  getTip(tipId: string): Promise<TipResult> {
    return this.tips.getTip(tipId);
  }
}
