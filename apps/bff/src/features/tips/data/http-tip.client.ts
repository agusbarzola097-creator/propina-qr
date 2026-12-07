import { adminTipPageSchema, type AdminTipPage, type ListTipsQuery } from '@propina/bff-contract';
import type { UpstreamClient } from '../../../core/http/upstream-client.js';
import type { TipRepository } from '../domain/tip.repository.js';

export class HttpTipClient implements TipRepository {
  constructor(private readonly upstream: UpstreamClient) {}

  async list(query: ListTipsQuery): Promise<AdminTipPage> {
    const body = await this.upstream.json({ method: 'GET', path: '/v1/admin/tips', query });
    return adminTipPageSchema.parse(body);
  }
}
