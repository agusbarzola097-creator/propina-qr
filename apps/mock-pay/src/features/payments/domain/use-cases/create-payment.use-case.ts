import { IdempotencyKeyReusedError } from '../../../../core/errors/app-error.js';
import type { Payment } from '../entities/payment.entity.js';
import type { PaymentRepository } from '../repositories/payment.repository.js';
import { IdempotencyKey } from '../value-objects/idempotency-key.value-object.js';
import {
  PaymentRequest,
  type PaymentRequestData,
} from '../value-objects/payment-request.value-object.js';
import { generatePaymentId } from '../value-objects/prefixed-id.value-object.js';

export interface CreatePaymentInput extends PaymentRequestData {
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
    const idempotencyKey = IdempotencyKey.parse(input.idempotencyKey).value;
    const request = PaymentRequest.create(input);
    const requestFingerprint = request.fingerprint();
    const createdAt = this.now();

    const { payment, created } = await this.payments.createIfAbsent({
      id: generatePaymentId(),
      idempotencyKey,
      requestFingerprint,
      amount: request.amount,
      currency: request.currency,
      description: request.description,
      externalReference: request.externalReference,
      notificationUrl: request.notificationUrl,
      returnUrl: request.returnUrl,
      createdAt,
      expiresAt: new Date(createdAt.getTime() + this.ttlSeconds * 1000),
    });

    if (!created && payment.requestFingerprint !== requestFingerprint) {
      throw new IdempotencyKeyReusedError();
    }
    return { payment, replayed: !created };
  }
}
