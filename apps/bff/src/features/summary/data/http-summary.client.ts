import { summarySchema, type Summary, type SummaryQuery } from '@propina/bff-contract';
import type { UpstreamClient } from '../../../core/http/upstream-client.js';
import type { SummaryRepository } from '../domain/summary.repository.js';

export class HttpSummaryClient implements SummaryRepository {
  constructor(private readonly upstream: UpstreamClient) {}

  async get(query: SummaryQuery): Promise<Summary> {
    const body = await this.upstream.json({ method: 'GET', path: '/v1/admin/summary', query });
    return summarySchema.parse(body);
  }
}
