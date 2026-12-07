import type { FastifyPluginAsync } from 'fastify';
import { mapError } from '../../../core/server/map-error.js';
import { createPanelController, type PanelControllerDeps } from './panel.controller.js';
import { requirePanelPassword } from './require-panel-password.middleware.js';

export interface PanelRoutesOptions extends PanelControllerDeps {
  readonly password: string;
}

export const panelRoutes: FastifyPluginAsync<PanelRoutesOptions> = async (app, options) => {
  const controller = createPanelController(options);

  app.setErrorHandler((error, request, reply) => {
    const { status } = mapError(error);
    if (status >= 500) request.log.error({ err: error }, 'request failed');
    return reply
      .status(status)
      .type('text/plain; charset=utf-8')
      .send(status === 401 ? 'Unauthorized' : 'Error');
  });
  app.addHook('onRequest', requirePanelPassword(options.password));
  app.addHook('onSend', async (_request, reply) => {
    reply.header('X-Frame-Options', 'DENY');
    reply.header('Cache-Control', 'no-store');
  });

  app.get('/panel', controller.show);
};
