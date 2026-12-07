import type { ListRecentDeliveriesUseCase } from '../../payments/domain/use-cases/list-recent-deliveries.use-case.js';
import type { ListRecentPaymentsUseCase } from '../../payments/domain/use-cases/list-recent-payments.use-case.js';
import type { PanelDelivery, PanelPayment, PanelReadModel } from '../domain/panel.repository.js';

// Reads through the use-cases the payments feature exposes, never its tables.
export class PaymentsFeaturePanelRepository implements PanelReadModel {
  constructor(
    private readonly listPayments: ListRecentPaymentsUseCase,
    private readonly listDeliveries: ListRecentDeliveriesUseCase,
  ) {}

  async recentPayments(limit: number): Promise<PanelPayment[]> {
    const { payments } = await this.listPayments.execute({ limit });
    return payments.map((payment) => ({
      id: payment.id,
      createdAt: payment.createdAt,
      amount: payment.amount,
      currency: payment.currency,
      status: payment.status,
      externalReference: payment.externalReference,
      expiresAt: payment.expiresAt,
    }));
  }

  async recentDeliveries(limit: number): Promise<PanelDelivery[]> {
    const { deliveries } = await this.listDeliveries.execute({ limit });
    return [...deliveries];
  }
}
