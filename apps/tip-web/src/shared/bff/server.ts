import 'server-only';
import { headers } from 'next/headers';
import { pickForwardedHeaders } from './forwarded-headers';
import { bffRequest, type BffReply, type BffRequestInit } from './transport';

/** Server-side reads: `BFF_INTERNAL_URL` is read on every call, so it is a runtime setting.
 *  The visitor's IP and request id go along, or every customer would share one rate-limit bucket. */
export async function bffFromServer(path: string, init: BffRequestInit = {}): Promise<BffReply> {
  const baseUrl = process.env.BFF_INTERNAL_URL;
  if (!baseUrl) throw new Error('BFF_INTERNAL_URL is not set');
  const forwarded = pickForwardedHeaders(await headers());
  return bffRequest(baseUrl, path, { ...init, headers: { ...forwarded, ...init.headers } });
}
