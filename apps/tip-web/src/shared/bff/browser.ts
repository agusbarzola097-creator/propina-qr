import { bffRequest, type BffReply, type BffRequestInit } from './transport';

const SAME_ORIGIN_PROXY = '/api';

/** Browser calls go through the frontend's own `/api/*` proxy, never to the bff directly. */
export function bffFromBrowser(path: string, init?: BffRequestInit): Promise<BffReply> {
  return bffRequest(SAME_ORIGIN_PROXY, path, init);
}
