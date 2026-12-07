import { adminResponseSchema } from '@propina/bff-contract';
import type { UpstreamClient } from '../../../core/http/upstream-client.js';
import type { Admin } from '../domain/admin.entity.js';
import type {
  AdminCredentials,
  AdminCredentialsRepository,
} from '../domain/admin-credentials.repository.js';

export class HttpAdminCredentialsClient implements AdminCredentialsRepository {
  constructor(private readonly upstream: UpstreamClient) {}

  async verify(credentials: AdminCredentials): Promise<Admin> {
    const body = await this.upstream.json({
      method: 'POST',
      path: '/v1/admin/auth/verify',
      body: credentials,
    });
    return adminResponseSchema.parse(body).admin;
  }
}
