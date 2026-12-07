import type {
  AdminTipPage,
  ListTipsQuery,
  Summary,
  SummaryQuery,
} from '@propina/bff-contract';

export interface AdminTipRepository {
  listTips(query: ListTipsQuery): Promise<AdminTipPage>;
  getSummary(query: SummaryQuery): Promise<Summary>;
}
