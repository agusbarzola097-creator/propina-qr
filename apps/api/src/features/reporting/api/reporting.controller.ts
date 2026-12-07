import type { z } from 'zod';
import type { GetSummaryUseCase } from '../domain/use-cases/get-summary.use-case.js';
import type { ListTipsUseCase } from '../domain/use-cases/list-tips.use-case.js';
import type { summaryQuerySchema, tipsQuerySchema } from './reporting.schema.js';

export interface ReportingUseCases {
  readonly listTips: ListTipsUseCase;
  readonly getSummary: GetSummaryUseCase;
}

export class ReportingController {
  constructor(private readonly useCases: ReportingUseCases) {}

  async listTips(query: z.infer<typeof tipsQuerySchema>) {
    const { items, page, pageSize, total } = await this.useCases.listTips.execute(query);
    return {
      items: items.map((tip) => ({
        ...tip,
        createdAt: tip.createdAt.toISOString(),
        paidAt: tip.paidAt?.toISOString() ?? null,
      })),
      page,
      pageSize,
      total,
    };
  }

  async summary(query: z.infer<typeof summaryQuerySchema>) {
    const { summary } = await this.useCases.getSummary.execute(query);
    return {
      ...summary,
      byRestaurant: [...summary.byRestaurant],
      byStaff: [...summary.byStaff],
    };
  }
}
