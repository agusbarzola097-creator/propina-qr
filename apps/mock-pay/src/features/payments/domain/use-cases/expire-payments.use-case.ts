import {
  buildPaymentNotification,
  type WebhookPolicy,
} from '../entities/payment-notification.entity.js';
import type { PaymentRepository } from '../repositories/payment.repository.js';

const BATCH_SIZE = 50;

export interface ExpirePaymentsOutput {
  readonly expired: number;
}

export class ExpirePaymentsUseCase {
  constructor(
    private readonly payments: PaymentRepository,
    private readonly now: () => Date,
    private readonly webhookPolicy: WebhookPolicy,
  ) {}

  async execute(): Promise<ExpirePaymentsOutput> {
    const now = this.now();
    let expired = 0;
    for (;;) {
      const batch = await this.payments.expireDue(now, BATCH_SIZE, (payment, status) =>
        buildPaymentNotification(payment, status, this.webhookPolicy, now),
      );
      expired += batch;
      if (batch < BATCH_SIZE) return { expired };
    }
  }
}
