import { UnauthorizedError } from '../../../../core/errors/app-error.js';
import type { ReceivePaymentWebhookUseCase } from '../domain/use-cases/receive-payment-webhook.use-case.js';
import { isValidWebhookSignature } from './webhook-signature.js';
import { parseWebhookBody } from './webhook.schema.js';

export class WebhookController {
  constructor(
    private readonly receive: ReceivePaymentWebhookUseCase,
    private readonly webhookSecret: string,
  ) {}

  async handle(rawBody: Buffer, signature: string | undefined): Promise<void> {
    if (!isValidWebhookSignature(this.webhookSecret, rawBody, signature)) {
      throw new UnauthorizedError('INVALID_SIGNATURE', 'Invalid webhook signature');
    }
    const { payload, body } = parseWebhookBody(rawBody);
    await this.receive.execute({
      eventId: payload.id,
      paymentId: payload.data.payment_id,
      status: payload.data.status,
      externalReference: payload.data.external_reference,
      payload: body,
    });
  }
}
