import { DEFAULT_PAGE_SIZE, uuidSchema } from '@propina/bff-contract';
import { isAcceptedDate } from '@/shared/format/dates';
import { firstParam, type RawSearchParams } from '@/shared/url/search-params';
import { tipsHref } from './routes';
import { ESTADOS, STATUS_BY_ESTADO, type Estado } from './tip-status';

export interface TipsFilters {
  readonly restaurantId?: string;
  readonly staffId?: string;
  readonly estado?: Estado;
  readonly from?: string;
  readonly to?: string;
  readonly page: number;
}

export type TipsFilterPatch = Partial<Omit<TipsFilters, 'page'>>;

function validUuid(value: string | undefined): string | undefined {
  return uuidSchema.safeParse(value).success ? value : undefined;
}

function validDate(value: string | undefined): string | undefined {
  return isAcceptedDate(value) ? value : undefined;
}

export const MAX_PAGE = 100_000;

function validPage(value: string | undefined): number {
  const page = Number(value);
  return Number.isInteger(page) && page >= 1 && page <= MAX_PAGE ? page : 1;
}

/** Reads the screen's query string; a value that isn't valid is dropped, not an error. */
export function parseTipsFilters(raw: RawSearchParams): TipsFilters {
  const estado = firstParam(raw, 'estado');
  return {
    restaurantId: validUuid(firstParam(raw, 'local')),
    staffId: validUuid(firstParam(raw, 'persona')),
    estado: ESTADOS.find((value) => value === estado),
    from: validDate(firstParam(raw, 'desde')),
    to: validDate(firstParam(raw, 'hasta')),
    page: validPage(firstParam(raw, 'pagina')),
  };
}

/** The bff's `GET /admin/tips` query. */
export function toTipsQuery(filters: TipsFilters) {
  return {
    restaurantId: filters.restaurantId,
    staffId: filters.staffId,
    status: filters.estado ? STATUS_BY_ESTADO[filters.estado] : undefined,
    from: filters.from,
    to: filters.to,
    page: filters.page,
    pageSize: DEFAULT_PAGE_SIZE,
  };
}

export function tipsFiltersHref(filters: TipsFilters): string {
  const params = new URLSearchParams();
  if (filters.restaurantId) params.set('local', filters.restaurantId);
  if (filters.staffId) params.set('persona', filters.staffId);
  if (filters.estado) params.set('estado', filters.estado);
  if (filters.from) params.set('desde', filters.from);
  if (filters.to) params.set('hasta', filters.to);
  if (filters.page > 1) params.set('pagina', String(filters.page));
  const query = params.toString();
  return query ? `${tipsHref}?${query}` : tipsHref;
}

/** Changing any filter goes back to page 1. */
export function withFilterChange(filters: TipsFilters, patch: TipsFilterPatch): TipsFilters {
  return { ...filters, ...patch, page: 1 };
}

export function clearFilters(): TipsFilters {
  return { page: 1 };
}

export function countActiveFilters(filters: TipsFilters): number {
  return [filters.restaurantId, filters.staffId, filters.estado, filters.from, filters.to].filter(
    Boolean,
  ).length;
}

export function hasInvalidDateRange(filters: TipsFilters): boolean {
  return Boolean(filters.from && filters.to && filters.to < filters.from);
}
