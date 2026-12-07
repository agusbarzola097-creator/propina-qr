import type { QrFormat } from '@propina/bff-contract';
import QRCode from 'qrcode';
import type { QrImageRepository } from '../../domain/repositories/qr-image.repository.js';

const PNG_WIDTH_PX = 1024;
const QUIET_ZONE_MODULES = 4;
const COMMON = {
  errorCorrectionLevel: 'M',
  margin: QUIET_ZONE_MODULES,
  color: { dark: '#000000', light: '#FFFFFF' },
} as const;

export class QrcodeQrImageClient implements QrImageRepository {
  async render(text: string, format: QrFormat): Promise<Buffer> {
    if (format === 'svg') {
      return Buffer.from(await QRCode.toString(text, { ...COMMON, type: 'svg' }), 'utf8');
    }
    return QRCode.toBuffer(text, { ...COMMON, type: 'png', width: PNG_WIDTH_PX });
  }
}
