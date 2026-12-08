import 'server-only';
import { publicCodeSchema, publicStaffSchema, type PublicStaff } from '@propina/bff-contract';
import { bffFromServer } from '../../../shared/bff/server';
import type { BffReply } from '../../../shared/bff/transport';

export type StaffLookup =
  { kind: 'found'; staff: PublicStaff } | { kind: 'not-found' } | { kind: 'failed' };

export function mapStaffReply(reply: BffReply): StaffLookup {
  if (reply.kind === 'unreachable') return { kind: 'failed' };
  if (reply.status === 404) return { kind: 'not-found' };
  if (reply.status !== 200) return { kind: 'failed' };
  const parsed = publicStaffSchema.safeParse(reply.body);
  return parsed.success ? { kind: 'found', staff: parsed.data } : { kind: 'failed' };
}

/** Server-only read (the bff's private URL). A malformed code is "not found" without a call. */
export async function lookupStaff(publicCode: string): Promise<StaffLookup> {
  if (!publicCodeSchema.safeParse(publicCode).success) return { kind: 'not-found' };
  return mapStaffReply(await bffFromServer(`/tip/staff/${encodeURIComponent(publicCode)}`));
}
