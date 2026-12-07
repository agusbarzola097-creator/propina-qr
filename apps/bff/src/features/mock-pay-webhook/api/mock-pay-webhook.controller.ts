import { errorEnvelopeSchema } from '@propina/bff-contract';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { UnsupportedMediaTypeError } from '../../../core/errors/app-error.js';
import type {
  WebhookForwardRepository,
  WebhookForwardResponse,
} from '../domain/webhook-forward.repository.js';

const JSON_MEDIA_TYPE = 'application/json';
const HTTP_UNAUTHORIZED = 401;
const UNAUTHORIZED_CALLER = 'UNAUTHORIZED_CALLER';

const isJson = (contentType: string | undefined): contentType is string =>
  contentType?.split(';')[0]?.trim().toLowerCase() === JSON_MEDIA_TYPE;

function isRejectedToken(answer: WebhookForwardResponse): boolean {
  if (answer.status !== HTTP_UNAUTHORIZED) return false;
  try {
    const envelope = errorEnvelopeSchema.safeParse(JSON.parse(answer.body.toString('utf8')));
    return envelope.success && envelope.data.error.code === UNAUTHORIZED_CALLER;
  } catch {
    return false;
  }
}

export class MockPayWebhookController {
  constructor(private readonly webhook: WebhookForwardRepository) {}

  async relay(request: FastifyRequest, reply: FastifyReply): Promise<FastifyReply> {
    const contentType = request.headers['content-type'];
    if (!isJson(contentType) || !Buffer.isBuffer(request.body)) {
      throw new UnsupportedMediaTypeError();
    }
    const signature = request.headers['x-mockpay-signature'];
    const answer = await this.webhook.forward({
      body: request.body,
      contentType,
      signature: typeof signature === 'string' ? signature : undefined,
    });
    // The answer is relayed as it came so mock-pay retries correctly; the misconfiguration is logged here.
    if (isRejectedToken(answer)) {
      request.log.error('The api rejected the internal token: check INTERNAL_API_TOKEN');
    }
    if (answer.contentType) reply.header('content-type', answer.contentType);
    return reply.code(answer.status).send(answer.body.length > 0 ? answer.body : undefined);
  }
}
