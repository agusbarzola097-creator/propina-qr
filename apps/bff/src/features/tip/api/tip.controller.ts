import type { CreateTipBody } from '@propina/bff-contract';
import type { GetTipStaffUseCase } from '../domain/get-tip-staff.use-case.js';
import type { TipRepository } from '../domain/tip.repository.js';

export class TipController {
  constructor(
    private readonly tips: TipRepository,
    private readonly getTipStaff: GetTipStaffUseCase,
  ) {}

  getStaff(publicCode: string) {
    return this.getTipStaff.execute({ publicCode });
  }

  createTip(idempotencyKey: string, body: CreateTipBody) {
    return this.tips.createTip({ idempotencyKey, body });
  }

  getTip(tipId: string) {
    return this.tips.getTip(tipId);
  }
}
