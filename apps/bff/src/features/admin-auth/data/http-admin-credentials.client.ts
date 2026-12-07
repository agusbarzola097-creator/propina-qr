import { adminResponseSchema, type Admin, type LoginBody } from '@propina/bff-contract';
import type { UpstreamClient } from '../../../core/http/upstream-client.js';
import type { AdminCredentialsRepository } from '../domain/admin-credentials.repository.js';

export class HttpAdminCredentialsClient implements AdminCredentialsRepository {
  constructor(private readonly upstream: UpstreamClient) {}

  async verify(credentials: LoginBody): Promise<Admin> {
    const body = await this.upstream.json({
      method: 'POST',
      path: '/v1/admin/auth/verify',
      body: credentials,
    });
    return adminResponseSchema.parse(body).admin;
  }
}
