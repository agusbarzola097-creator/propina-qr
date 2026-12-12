import { tipResultSchema, uuidSchema, type TipResult } from '@propina/bff-contract';
import { bffFromBrowser } from '../../../shared/bff/browser';
import type { BffReply } from '../../../shared/bff/transport';

export type TipResultLookup =
  { kind: 'found'; tip: TipResult } | { kind: 'not-found' } | { kind: 'failed' };

export function mapTipReply(reply: BffReply): TipResultLookup {
  if (reply.kind === 'unreachable') return { kind: 'failed' };
  if (reply.status === 404) return { kind: 'not-found' };
  if (reply.status !== 200) return { kind: 'failed' };
  const parsed = tipResultSchema.safeParse(reply.body);
  return parsed.success ? { kind: 'found', tip: parsed.data } : { kind: 'failed' };
}

/** The real state, read by tipId. The query string of the return URL is never consulted. */
export async function fetchTipResult(tipId: string): Promise<TipResultLookup> {
  if (!uuidSchema.safeParse(tipId).success) return { kind: 'not-found' };
  return mapTipReply(await bffFromBrowser(`/tip/tips/${encodeURIComponent(tipId)}`));
}
