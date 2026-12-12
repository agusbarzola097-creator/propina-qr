import type { FastifyPluginAsync } from 'fastify';
import type { Database } from '../../../core/database/database.js';
import { tipRoutes } from './api/routes.js';
import {
  HttpPaymentProviderClient,
  type MockPayCreateConfig,
} from './data/http-payment-provider.client.js';
import { PgTipResultRepository } from './data/repositories/pg-tip-result.repository.js';
import { PgTipStaffRepository } from './data/repositories/pg-tip-staff.repository.js';
import { PgTipRepository } from './data/repositories/pg-tip.repository.js';
import {
  CreateTipUseCase,
  type ProviderCallbackUrls,
} from './domain/use-cases/create-tip.use-case.js';
import { GetTipUseCase } from './domain/use-cases/get-tip.use-case.js';

export interface CheckoutOptions {
  readonly db: Database;
  readonly provider: MockPayCreateConfig;
  readonly callbacks: ProviderCallbackUrls;
}

export function createCheckout({ db, provider, callbacks }: CheckoutOptions): FastifyPluginAsync {
  return async (app) => {
    const client = new HttpPaymentProviderClient(provider, app.log);
    await app.register(
      tipRoutes({
        create: new CreateTipUseCase(
          new PgTipRepository(db),
          new PgTipStaffRepository(db),
          client,
          callbacks,
        ),
        get: new GetTipUseCase(new PgTipResultRepository(db)),
      }),
    );
  };
}
