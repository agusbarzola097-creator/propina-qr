import { summarySchema, type Summary } from '@propina/bff-contract';
import { bffGet } from '@/shared/bff/server';
import type { DateRange } from './period';

export function getSummary(range: DateRange): Promise<Summary> {
  return bffGet('/admin/summary', summarySchema, { from: range.from, to: range.to });
}
