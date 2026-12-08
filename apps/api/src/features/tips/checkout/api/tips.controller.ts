import type { z } from 'zod';
import type { CreateTipUseCase } from '../domain/use-cases/create-tip.use-case.js';
import type { GetTipUseCase } from '../domain/use-cases/get-tip.use-case.js';
import type {
  createTipBodySchema,
  createTipResponseSchema,
  tipResultSchema,
} from './tips.schema.js';

export interface TipUseCases {
  readonly create: CreateTipUseCase;
  readonly get: GetTipUseCase;
}

export class TipsController {
  constructor(private readonly useCases: TipUseCases) {}

  create(
    idempotencyKey: string,
    body: z.infer<typeof createTipBodySchema>,
  ): Promise<z.infer<typeof createTipResponseSchema>> {
    return this.useCases.create.execute({ idempotencyKey, ...body });
  }

  async get(params: { tipId: string }): Promise<z.infer<typeof tipResultSchema>> {
    const { tip } = await this.useCases.get.execute({ tipId: params.tipId });
    return {
      tipId: tip.id,
      status: tip.status,
      amountCents: tip.amountCents,
      currency: tip.currency,
      staff: { displayName: tip.staffDisplayName, publicCode: tip.staffPublicCode },
      restaurant: { name: tip.restaurantName },
      paidAt: tip.paidAt?.toISOString() ?? null,
    };
  }
}
