import { IdempotencyKeyReusedError } from '../../../../core/errors/app-error.js';
import type { Payment } from '../entities/payment.entity.js';
import type { PaymentRepository } from '../payment.repository.js';
import {
  fingerprintOf,
  generatePaymentId,
  parseIdempotencyKey,
  type PaymentRequest,
} from '../payment-request.value-object.js';

export interface CreatePaymentInput extends PaymentRequest {
  readonly idempotencyKey: string | undefined;
}

export interface CreatePaymentOutput {
  readonly payment: Payment;
  readonly replayed: boolean;
}

export class CreatePaymentUseCase {
  constructor(
    private readonly payments: PaymentRepository,
    private readonly now: () => Date,
    private readonly ttlSeconds: number,
  ) {}

  async execute(input: CreatePaymentInput): Promise<CreatePaymentOutput> {
    const idempotencyKey = parseIdempotencyKey(input.idempotencyKey);
    const requestFingerprint = fingerprintOf(input);
    const createdAt = this.now();

    const { payment, created } = await this.payments.createIfAbsent({
      id: generatePaymentId(),
      idempotencyKey,
      requestFingerprint,
      amount: input.amount,
      currency: input.currency,
      description: input.description,
      externalReference: input.externalReference,
      notificationUrl: input.notificationUrl,
      returnUrl: input.returnUrl,
      createdAt,
      expiresAt: new Date(createdAt.getTime() + this.ttlSeconds * 1000),
    });

    if (!created && payment.requestFingerprint !== requestFingerprint) {
      throw new IdempotencyKeyReusedError();
    }
    return { payment, replayed: !created };
  }
}
