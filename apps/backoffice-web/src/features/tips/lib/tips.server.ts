import { adminTipPageSchema, type AdminTipPage } from '@propina/bff-contract';
import { bffGet } from '@/shared/bff/server';
import { toTipsQuery, type TipsFilters } from './tips-filters';

export function listTips(filters: TipsFilters): Promise<AdminTipPage> {
  return bffGet('/admin/tips', adminTipPageSchema, toTipsQuery(filters));
}
