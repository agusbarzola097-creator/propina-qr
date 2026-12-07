import type { AdminTipPage, ListTipsQuery } from '@propina/bff-contract';

export interface TipRepository {
  list(query: ListTipsQuery): Promise<AdminTipPage>;
}
