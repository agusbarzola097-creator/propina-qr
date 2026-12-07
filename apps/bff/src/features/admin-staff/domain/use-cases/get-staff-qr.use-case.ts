import type { QrFormat } from '@propina/bff-contract';
import { buildTipUrl } from '../staff.entity.js';
import type { QrImageRepository } from '../repositories/qr-image.repository.js';
import type { StaffRepository } from '../repositories/staff.repository.js';

export interface GetStaffQrInput {
  readonly id: string;
  readonly format: QrFormat;
}
export interface GetStaffQrOutput {
  readonly publicCode: string;
  readonly image: Buffer;
}

export class GetStaffQrUseCase {
  constructor(
    private readonly staff: StaffRepository,
    private readonly images: QrImageRepository,
    private readonly tipWebPublicUrl: string,
  ) {}

  async execute(input: GetStaffQrInput): Promise<GetStaffQrOutput> {
    const { publicCode } = await this.staff.get(input.id);
    const image = await this.images.render(
      buildTipUrl(this.tipWebPublicUrl, publicCode),
      input.format,
    );
    return { publicCode, image };
  }
}
