import type { QrFormat } from '@propina/bff-contract';
import type { FastifyReply } from 'fastify';
import type { GetStaffQrUseCase } from '../domain/use-cases/get-staff-qr.use-case.js';

const CONTENT_TYPES: Record<QrFormat, string> = { png: 'image/png', svg: 'image/svg+xml' };

export class StaffController {
  constructor(private readonly getStaffQr: GetStaffQrUseCase) {}

  async sendQr(
    input: { id: string; format: QrFormat; download: boolean },
    reply: FastifyReply,
  ): Promise<FastifyReply> {
    const { publicCode, image } = await this.getStaffQr.execute(input);
    const disposition = input.download
      ? `attachment; filename="qr-${publicCode}.${input.format}"`
      : 'inline';
    return reply
      .header('content-type', CONTENT_TYPES[input.format])
      .header('content-disposition', disposition)
      .send(image);
  }
}
