import type { UpstreamClient } from '../../../core/http/upstream-client.js';
import type {
  WebhookForwardRepository,
  WebhookForwardRequest,
  WebhookForwardResponse,
} from '../domain/webhook-forward.repository.js';

export class HttpWebhookForwardClient implements WebhookForwardRepository {
  constructor(private readonly upstream: UpstreamClient) {}

  forward({
    body,
    contentType,
    signature,
  }: WebhookForwardRequest): Promise<WebhookForwardResponse> {
    return this.upstream.raw({
      path: '/webhooks/mock-pay',
      body,
      headers: {
        'content-type': contentType,
        ...(signature === undefined ? {} : { 'x-mockpay-signature': signature }),
      },
    });
  }
}
