import type { TipStatus } from '@propina/bff-contract';
import { t } from '@/i18n';

export type BadgeTone = 'success' | 'danger' | 'neutral';

/** The spec's `estado` value in the URL, mapped to the contract's `status`. */
export const STATUS_BY_ESTADO = {
  aprobada: 'approved',
  pendiente: 'pending',
  rechazada: 'rejected',
  vencida: 'expired',
} as const satisfies Record<string, TipStatus>;

export type Estado = keyof typeof STATUS_BY_ESTADO;

export const ESTADOS = Object.keys(STATUS_BY_ESTADO) as Estado[];

export function estadoLabel(estado: Estado): string {
  return t.tips.status[STATUS_BY_ESTADO[estado]];
}

const TONE_BY_STATUS: Record<TipStatus, BadgeTone> = {
  approved: 'success',
  rejected: 'danger',
  pending: 'neutral',
  expired: 'neutral',
};

export function statusBadge(status: TipStatus): { label: string; tone: BadgeTone } {
  return { label: t.tips.status[status], tone: TONE_BY_STATUS[status] };
}
