import type { FastifyPluginAsync, preParsingAsyncHookHandler } from 'fastify';
import type { AppConfig } from '../../core/config/config.js';
import type { UpstreamClient } from '../../core/http/upstream-client.js';
import { staffRoutes } from './api/routes.js';
import { HttpStaffClient } from './data/clients/http-staff.client.js';
import { QrcodeQrImageClient } from './data/clients/qrcode-qr-image.client.js';
import { CreateStaffUseCase } from './domain/use-cases/create-staff.use-case.js';
import { GetStaffQrUseCase } from './domain/use-cases/get-staff-qr.use-case.js';
import { GetStaffUseCase } from './domain/use-cases/get-staff.use-case.js';
import { ListStaffUseCase } from './domain/use-cases/list-staff.use-case.js';
import { UpdateStaffUseCase } from './domain/use-cases/update-staff.use-case.js';

export const createStaff =
  (
    upstream: UpstreamClient,
    config: Pick<AppConfig, 'tipWebPublicUrl'>,
    guard: preParsingAsyncHookHandler,
  ): FastifyPluginAsync =>
  async (app) => {
    const staff = new HttpStaffClient(upstream);
    const url = config.tipWebPublicUrl;
    await app.register(staffRoutes, {
      prefix: '/admin/staff',
      listStaff: new ListStaffUseCase(staff, url),
      getStaff: new GetStaffUseCase(staff, url),
      createStaff: new CreateStaffUseCase(staff, url),
      updateStaff: new UpdateStaffUseCase(staff, url),
      getStaffQr: new GetStaffQrUseCase(staff, new QrcodeQrImageClient(), url),
      guard,
    });
  };
