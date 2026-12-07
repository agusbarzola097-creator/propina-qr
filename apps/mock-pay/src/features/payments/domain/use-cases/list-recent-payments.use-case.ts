import type { Payment } from '../entities/payment.entity.js';
import type { PaymentRepository } from '../repositories/payment.repository.js';

export interface ListRecentPaymentsInput {
  readonly limit: number;
}

export interface ListRecentPaymentsOutput {
  readonly payments: readonly Payment[];
}

export class ListRecentPaymentsUseCase {
  constructor(private readonly payments: PaymentRepository) {}

  async execute(input: ListRecentPaymentsInput): Promise<ListRecentPaymentsOutput> {
    return { payments: await this.payments.listRecent(input.limit) };
  }
}
