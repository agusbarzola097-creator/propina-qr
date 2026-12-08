import type { TipStatus } from '@propina/bff-contract';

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

export const ESTADO_LABEL: Record<Estado, string> = {
  aprobada: 'Aprobada',
  pendiente: 'Pendiente',
  rechazada: 'Rechazada',
  vencida: 'Vencida',
};

const TONE_BY_STATUS: Record<TipStatus, BadgeTone> = {
  approved: 'success',
  rejected: 'danger',
  pending: 'neutral',
  expired: 'neutral',
};

const LABEL_BY_STATUS: Record<TipStatus, string> = {
  approved: 'Aprobada',
  pending: 'Pendiente',
  rejected: 'Rechazada',
  expired: 'Vencida',
};

export function statusBadge(status: TipStatus): { label: string; tone: BadgeTone } {
  return { label: LABEL_BY_STATUS[status], tone: TONE_BY_STATUS[status] };
}
