import type {
  CreateStaffBody,
  ListStaffQuery,
  QrFormat,
  Staff,
  UpdateStaffBody,
} from '@propina/bff-contract';
import type { FastifyReply } from 'fastify';
import type { CreateStaffUseCase } from '../domain/use-cases/create-staff.use-case.js';
import type { GetStaffQrUseCase } from '../domain/use-cases/get-staff-qr.use-case.js';
import type { GetStaffUseCase } from '../domain/use-cases/get-staff.use-case.js';
import type { ListStaffUseCase } from '../domain/use-cases/list-staff.use-case.js';
import type { UpdateStaffUseCase } from '../domain/use-cases/update-staff.use-case.js';

const CONTENT_TYPES: Record<QrFormat, string> = { png: 'image/png', svg: 'image/svg+xml' };
// The body is an image the browser must show and nothing else: no sniffing, no active content.
const QR_SECURITY_HEADERS = {
  'x-content-type-options': 'nosniff',
  'content-security-policy': "default-src 'none'",
} as const;

export interface StaffUseCases {
  readonly listStaff: ListStaffUseCase;
  readonly getStaff: GetStaffUseCase;
  readonly createStaff: CreateStaffUseCase;
  readonly updateStaff: UpdateStaffUseCase;
  readonly getStaffQr: GetStaffQrUseCase;
}

export interface QrRequest {
  readonly id: string;
  readonly format: QrFormat;
  readonly download: boolean;
}

export class StaffController {
  constructor(private readonly useCases: StaffUseCases) {}

  async list(query: ListStaffQuery): Promise<{ items: Staff[] }> {
    const { items } = await this.useCases.listStaff.execute(query);
    return { items: [...items] };
  }

  get(id: string): Promise<Staff> {
    return this.useCases.getStaff.execute({ id });
  }

  create(body: CreateStaffBody): Promise<Staff> {
    return this.useCases.createStaff.execute(body);
  }

  update(id: string, changes: UpdateStaffBody): Promise<Staff> {
    return this.useCases.updateStaff.execute({ id, changes });
  }

  async sendQr(request: QrRequest, reply: FastifyReply): Promise<FastifyReply> {
    const { publicCode, image } = await this.useCases.getStaffQr.execute({
      id: request.id,
      format: request.format,
    });
    const disposition = request.download
      ? `attachment; filename="qr-${publicCode}.${request.format}"`
      : 'inline';
    return reply
      .headers(QR_SECURITY_HEADERS)
      .header('content-type', CONTENT_TYPES[request.format])
      .header('content-disposition', disposition)
      .send(image);
  }
}
