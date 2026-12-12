import { z } from 'zod';
import { BadRequestError } from '../../../../core/errors/app-error.js';

export const webhookPayloadSchema = z.object({
  id: z.string().regex(/^evt_[A-Za-z0-9]{24}$/),
  type: z.literal('payment.updated'),
  data: z.object({
    payment_id: z.string().regex(/^pay_[A-Za-z0-9]{24}$/),
    status: z.enum(['approved', 'rejected', 'expired']),
    external_reference: z.uuid(),
  }),
});

export type WebhookPayload = z.infer<typeof webhookPayloadSchema>;

export interface ParsedWebhook {
  readonly payload: WebhookPayload;
  /** The body as sent, kept whole for the audit trail. */
  readonly body: unknown;
}

// Runs after the signature check: the bytes are authentic, but may not be what we expect.
export function parseWebhookBody(raw: Buffer): ParsedWebhook {
  let body: unknown;
  try {
    body = JSON.parse(raw.toString('utf8'));
  } catch {
    throw new BadRequestError('INVALID_PAYLOAD', 'The body is not valid JSON');
  }
  const result = webhookPayloadSchema.safeParse(body);
  if (!result.success) {
    const issue = result.error.issues[0];
    const path = issue?.path.join('.') ?? '';
    throw new BadRequestError(
      'INVALID_PAYLOAD',
      path ? `${path}: ${issue?.message}` : (issue?.message ?? 'Invalid payload'),
    );
  }
  return { payload: result.data, body };
}
