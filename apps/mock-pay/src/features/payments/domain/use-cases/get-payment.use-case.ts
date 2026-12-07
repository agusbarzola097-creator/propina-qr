import { PaymentNotFoundError } from '../../../../core/errors/app-error.js';
import type { Payment } from '../entities/payment.entity.js';
import type { PaymentRepository } from '../repositories/payment.repository.js';
import { canBePaymentId } from '../value-objects/prefixed-id.value-object.js';

export interface GetPaymentInput {
  readonly paymentId: string;
}

export interface GetPaymentOutput {
  readonly payment: Payment;
}

export class GetPaymentUseCase {
  constructor(private readonly payments: PaymentRepository) {}

  async execute(input: GetPaymentInput): Promise<GetPaymentOutput> {
    if (!canBePaymentId(input.paymentId)) throw new PaymentNotFoundError();
    const payment = await this.payments.findById(input.paymentId);
    if (!payment) throw new PaymentNotFoundError();
    return { payment };
  }
}
