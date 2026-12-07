import { PaymentNotFoundError } from '../../../../core/errors/app-error.js';
import {
  resolveConfirmation,
  type ConfirmationAction,
  type Payment,
} from '../entities/payment.entity.js';
import {
  buildPaymentNotification,
  type WebhookPolicy,
} from '../entities/payment-notification.entity.js';
import type { PaymentRepository } from '../repositories/payment.repository.js';
import { canBePaymentId } from '../value-objects/prefixed-id.value-object.js';

export interface ConfirmPaymentInput {
  readonly paymentId: string;
  readonly action: ConfirmationAction;
}

export interface ConfirmPaymentOutput {
  /** The payment as it stands after the confirmation, changed or not. */
  readonly payment: Payment;
}

export class ConfirmPaymentUseCase {
  constructor(
    private readonly payments: PaymentRepository,
    private readonly now: () => Date,
    private readonly webhookPolicy: WebhookPolicy,
  ) {}

  async execute(input: ConfirmPaymentInput): Promise<ConfirmPaymentOutput> {
    if (!canBePaymentId(input.paymentId)) throw new PaymentNotFoundError();
    const payment = await this.payments.findById(input.paymentId);
    if (!payment) throw new PaymentNotFoundError();

    const now = this.now();
    const target = resolveConfirmation(payment, input.action, now);
    if (!target) return { payment };

    const moved = await this.payments.transition(payment.id, target, now, (updated, status) =>
      buildPaymentNotification(updated, status, this.webhookPolicy, now),
    );
    if (moved) return { payment: moved };

    // A concurrent confirmation won the race; what is stored now is the answer.
    const current = await this.payments.findById(payment.id);
    return { payment: current ?? payment };
  }
}
