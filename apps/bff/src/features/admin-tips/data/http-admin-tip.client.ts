import {
  adminTipPageSchema,
  summarySchema,
  type AdminTipPage,
  type ListTipsQuery,
  type Summary,
  type SummaryQuery,
} from '@propina/bff-contract';
import type { UpstreamClient } from '../../../core/http/upstream-client.js';
import type { AdminTipRepository } from '../domain/admin-tip.repository.js';

export class HttpAdminTipClient implements AdminTipRepository {
  constructor(private readonly upstream: UpstreamClient) {}

  async listTips(query: ListTipsQuery): Promise<AdminTipPage> {
    const body = await this.upstream.json({ method: 'GET', path: '/v1/admin/tips', query });
    return adminTipPageSchema.parse(body);
  }

  async getSummary(query: SummaryQuery): Promise<Summary> {
    const body = await this.upstream.json({ method: 'GET', path: '/v1/admin/summary', query });
    return summarySchema.parse(body);
  }
}
