import type { QrFormat } from '@propina/bff-contract';

export interface QrImageRepository {
  /** Black on white, error correction M, 4-module margin; PNG at 1024 px or SVG. */
  render(text: string, format: QrFormat): Promise<Buffer>;
}
