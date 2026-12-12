import { uuidSchema } from '@propina/bff-contract';
import { firstParam, type RawSearchParams } from '@/shared/url/search-params';
import { staffListHref } from './routes';

export const STATUS_FILTERS = ['activos', 'inactivos', 'todos'] as const;
export type StatusFilter = (typeof STATUS_FILTERS)[number];

export interface StaffFilters {
  readonly restaurantId?: string;
  readonly status: StatusFilter;
}

const DEFAULT_STATUS: StatusFilter = 'activos';

export function parseStaffFilters(raw: RawSearchParams): StaffFilters {
  const local = firstParam(raw, 'local');
  const estado = firstParam(raw, 'estado');
  const restaurantId = uuidSchema.safeParse(local).success ? local : undefined;
  const status = STATUS_FILTERS.find((value) => value === estado) ?? DEFAULT_STATUS;
  return { restaurantId, status };
}

/** The bff's `active` query: absent for "todos". */
export function activeFlag(status: StatusFilter): boolean | undefined {
  if (status === 'activos') return true;
  if (status === 'inactivos') return false;
  return undefined;
}

export function staffFiltersHref(filters: StaffFilters): string {
  const params = new URLSearchParams();
  if (filters.restaurantId) params.set('local', filters.restaurantId);
  if (filters.status !== DEFAULT_STATUS) params.set('estado', filters.status);
  const query = params.toString();
  return query ? `${staffListHref}?${query}` : staffListHref;
}

/**
 * "Ver todo el personal" clears the filters back to the default view. When the screen already
 * is the default view that would change nothing, so it widens to everyone instead.
 */
export function showAllStaffHref(filters: StaffFilters): string {
  const isDefaultView = !filters.restaurantId && filters.status === DEFAULT_STATUS;
  return staffFiltersHref({ status: isDefaultView ? 'todos' : DEFAULT_STATUS });
}

export function hasStaffFilters(filters: StaffFilters): boolean {
  return Boolean(filters.restaurantId) || filters.status !== 'todos';
}
