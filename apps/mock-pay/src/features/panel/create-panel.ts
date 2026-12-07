import type { FastifyPluginAsync } from 'fastify';
import type { ListRecentDeliveriesUseCase } from '../payments/domain/use-cases/list-recent-deliveries.use-case.js';
import type { ListRecentPaymentsUseCase } from '../payments/domain/use-cases/list-recent-payments.use-case.js';
import { panelRoutes } from './api/routes.js';
import { PaymentsFeaturePanelRepository } from './data/payments-feature-panel.repository.js';
import { ViewPanelUseCase } from './domain/view-panel.use-case.js';

export interface PanelDeps {
  readonly listRecentPayments: ListRecentPaymentsUseCase;
  readonly listRecentDeliveries: ListRecentDeliveriesUseCase;
  readonly password: string;
  readonly webhookDuplicate: boolean;
  readonly webhookDelaySeconds: number;
}

export function createPanel(deps: PanelDeps): FastifyPluginAsync {
  const viewPanel = new ViewPanelUseCase(
    new PaymentsFeaturePanelRepository(deps.listRecentPayments, deps.listRecentDeliveries),
  );
  return async (app) => {
    await app.register(panelRoutes, {
      viewPanel,
      password: deps.password,
      modes: {
        webhookDuplicate: deps.webhookDuplicate,
        webhookDelaySeconds: deps.webhookDelaySeconds,
      },
    });
  };
}
