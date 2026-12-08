import type { TipStatus } from '@propina/bff-contract';
import { Badge } from '@/shared/ui/badge';
import { statusBadge } from '../lib/tip-status';

export function TipStatusBadge({ status }: { status: TipStatus }) {
  const { label, tone } = statusBadge(status);
  return <Badge tone={tone}>{label}</Badge>;
}
