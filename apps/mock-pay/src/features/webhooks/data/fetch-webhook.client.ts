import type {
  WebhookRequest,
  WebhookResponse,
  WebhookSender,
} from '../domain/repositories/webhook-sender.repository.js';

const TIMEOUT_MS = 5000;
const MAX_ERROR_LENGTH = 200;
const USER_AGENT = 'mock-pay-webhooks/1.0';

export class FetchWebhookClient implements WebhookSender {
  constructor(
    private readonly fetchImpl: typeof fetch = fetch,
    private readonly timeoutMs: number = TIMEOUT_MS,
  ) {}

  async send({ url, body, signature }: WebhookRequest): Promise<WebhookResponse> {
    try {
      const response = await this.fetchImpl(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-MockPay-Signature': signature,
          'User-Agent': USER_AGENT,
        },
        body,
        redirect: 'manual',
        signal: AbortSignal.timeout(this.timeoutMs),
      });
      await response.body?.cancel();
      return { statusCode: response.status };
    } catch (error) {
      return { error: describeFailure(error) };
    }
  }
}

function describeFailure(error: unknown): string {
  if (error instanceof Error && error.name === 'TimeoutError') return 'timeout';
  const message = error instanceof Error ? error.message : String(error);
  const cause =
    error instanceof Error && error.cause instanceof Error ? `: ${error.cause.message}` : '';
  return `${message}${cause}`.slice(0, MAX_ERROR_LENGTH);
}
