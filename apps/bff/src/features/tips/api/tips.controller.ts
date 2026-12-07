import type { AdminTipPage, ListTipsQuery } from '@propina/bff-contract';
import type { TipRepository } from '../domain/tip.repository.js';

export class TipsController {
  constructor(private readonly tips: TipRepository) {}

  list(query: ListTipsQuery): Promise<AdminTipPage> {
    return this.tips.list(query);
  }
}
