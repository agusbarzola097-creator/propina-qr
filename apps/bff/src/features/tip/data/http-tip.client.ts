import {
  createTipResponseSchema,
  publicStaffSchema,
  tipResultSchema,
  type CreateTipResponse,
  type TipResult,
} from '@propina/bff-contract';
import type { UpstreamClient } from '../../../core/http/upstream-client.js';
import type {
  ApiPublicStaff,
  CreateTipRequest,
  TipRepository,
} from '../domain/tip.repository.js';

const apiPublicStaffSchema = publicStaffSchema.omit({ initials: true });
const CREATE_TIP_TIMEOUT_MS = 10_000;

export class HttpTipClient implements TipRepository {
  constructor(private readonly upstream: UpstreamClient) {}

  async getStaffByCode(publicCode: string): Promise<ApiPublicStaff> {
    const body = await this.upstream.json({
      method: 'GET',
      path: `/v1/staff/by-code/${encodeURIComponent(publicCode)}`,
    });
    return apiPublicStaffSchema.parse(body);
  }

  async createTip({ idempotencyKey, body }: CreateTipRequest): Promise<CreateTipResponse> {
    const response = await this.upstream.json({
      method: 'POST',
      path: '/v1/tips',
      body,
      headers: { 'idempotency-key': idempotencyKey },
      timeoutMs: CREATE_TIP_TIMEOUT_MS,
    });
    return createTipResponseSchema.parse(response);
  }

  async getTip(tipId: string): Promise<TipResult> {
    const body = await this.upstream.json({ method: 'GET', path: `/v1/tips/${tipId}` });
    return tipResultSchema.parse(body);
  }
}
