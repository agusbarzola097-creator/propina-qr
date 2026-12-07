import type { PanelDelivery, PanelPayment, PanelReadModel } from './panel.repository.js';

const ROWS_PER_TABLE = 100;

export interface ViewPanelOutput {
  readonly payments: readonly PanelPayment[];
  readonly deliveries: readonly PanelDelivery[];
}

export class ViewPanelUseCase {
  constructor(private readonly panel: PanelReadModel) {}

  async execute(): Promise<ViewPanelOutput> {
    const [payments, deliveries] = await Promise.all([
      this.panel.recentPayments(ROWS_PER_TABLE),
      this.panel.recentDeliveries(ROWS_PER_TABLE),
    ]);
    return { payments, deliveries };
  }
}
