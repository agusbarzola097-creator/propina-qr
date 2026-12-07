import { PaymentNotFoundError } from '../../../../core/errors/app-error.js';
import type { Payment } from '../entities/payment.entity.js';
import type { PaymentRepository } from '../payment.repository.js';

export interface GetPaymentInput {
  readonly paymentId: string;
}

export interface GetPaymentOutput {
  readonly payment: Payment;
}

export class GetPaymentUseCase {
  constructor(private readonly payments: PaymentRepository) {}

  async execute(input: GetPaymentInput): Promise<GetPaymentOutput> {
    const payment = await this.payments.findById(input.paymentId);
    if (!payment) throw new PaymentNotFoundError();
    return { payment };
  }
}
