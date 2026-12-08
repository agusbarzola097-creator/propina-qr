import { bffRequest, type BffReply, type BffRequestInit } from './transport';

/** Server-side reads: `BFF_INTERNAL_URL` is read on every call, so it is a runtime setting. */
export function bffFromServer(path: string, init?: BffRequestInit): Promise<BffReply> {
  const baseUrl = process.env.BFF_INTERNAL_URL;
  if (!baseUrl) throw new Error('BFF_INTERNAL_URL is not set');
  return bffRequest(baseUrl, path, init);
}
