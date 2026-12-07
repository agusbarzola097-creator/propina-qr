import type { FastifyReply } from 'fastify';
import type { ViewPanelUseCase } from '../domain/view-panel.use-case.js';
import { renderPanelPage, type PanelModes } from './views/panel-page.view.js';

export interface PanelControllerDeps {
  readonly viewPanel: ViewPanelUseCase;
  readonly modes: PanelModes;
}

export function createPanelController({ viewPanel, modes }: PanelControllerDeps) {
  return {
    async show(_request: unknown, reply: FastifyReply) {
      const { payments, deliveries } = await viewPanel.execute();
      return reply
        .type('text/html; charset=utf-8')
        .send(renderPanelPage(payments, deliveries, modes));
    },
  };
}
