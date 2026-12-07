import type { FastifyPluginAsync } from 'fastify';
import type { Database } from '../../core/database/database.js';
import { panelRoutes } from './api/routes.js';
import { DrizzlePanelRepository } from './data/drizzle-panel.repository.js';
import { ViewPanelUseCase } from './domain/view-panel.use-case.js';

export interface PanelDeps {
  readonly db: Database;
  readonly password: string;
  readonly webhookDuplicate: boolean;
  readonly webhookDelaySeconds: number;
}

export function createPanel(deps: PanelDeps): FastifyPluginAsync {
  const viewPanel = new ViewPanelUseCase(new DrizzlePanelRepository(deps.db));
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
