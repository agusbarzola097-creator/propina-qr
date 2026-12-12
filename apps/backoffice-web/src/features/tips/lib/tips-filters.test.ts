import { listTipsQuerySchema } from '@propina/bff-contract';
import { describe, expect, it } from 'vitest';
import {
  clearFilters,
  countActiveFilters,
  hasInvalidDateRange,
  parseTipsFilters,
  tipsFiltersHref,
  toTipsQuery,
  withFilterChange,
} from './tips-filters';

const LOCAL = '0b5f2a9e-3c1d-4f7a-9a51-6f0d2b8e4c11';
const PERSONA = '5d0c1a2e-8b3f-4e6a-b7c9-1a2b3c4d5e6f';

describe('parseTipsFilters', () => {
  it('has no filters and page 1 for an empty query', () => {
    expect(parseTipsFilters({})).toEqual({
      restaurantId: undefined,
      staffId: undefined,
      estado: undefined,
      from: undefined,
      to: undefined,
      page: 1,
    });
  });

  it('reads every filter from the Spanish query names', () => {
    const filters = parseTipsFilters({
      local: LOCAL,
      persona: PERSONA,
      estado: 'aprobada',
      desde: '2026-12-01',
      hasta: '2026-12-31',
      pagina: '3',
    });
    expect(filters).toEqual({
      restaurantId: LOCAL,
      staffId: PERSONA,
      estado: 'aprobada',
      from: '2026-12-01',
      to: '2026-12-31',
      page: 3,
    });
  });

  it.each(['0', '-2', 'x', '1.5', '', '100001', '99999999999999999999'])(
    'falls back to page 1 for pagina=%j',
    (pagina) => {
      expect(parseTipsFilters({ pagina }).page).toBe(1);
    },
  );

  it('keeps the largest page', () => {
    expect(parseTipsFilters({ pagina: '100000' }).page).toBe(100000);
  });

  it.each(['0002-07-12', '0202-07-12', '1899-12-31', '20261-01-01'])(
    'drops desde and hasta the api would reject (%s)',
    (date) => {
      const filters = parseTipsFilters({ desde: date, hasta: date });
      expect(filters.from).toBeUndefined();
      expect(filters.to).toBeUndefined();
    },
  );

  it('drops invalid ids, states and dates', () => {
    const filters = parseTipsFilters({
      local: 'abc',
      persona: '123',
      estado: 'approved',
      desde: '2026-13-45',
      hasta: 'hoy',
    });
    expect(filters).toMatchObject({
      restaurantId: undefined,
      staffId: undefined,
      estado: undefined,
      from: undefined,
      to: undefined,
    });
  });

  it('takes the first value of a repeated parameter', () => {
    expect(parseTipsFilters({ estado: ['vencida', 'aprobada'] }).estado).toBe('vencida');
  });
});

describe('toTipsQuery', () => {
  it('maps estado to the contract status and passes the contract schema', () => {
    const query = toTipsQuery({ estado: 'rechazada', restaurantId: LOCAL, page: 2 });
    expect(query).toMatchObject({ status: 'rejected', restaurantId: LOCAL, page: 2, pageSize: 20 });
    expect(listTipsQuerySchema.safeParse(query).success).toBe(true);
  });

  it.each([
    ['aprobada', 'approved'],
    ['pendiente', 'pending'],
    ['rechazada', 'rejected'],
    ['vencida', 'expired'],
  ] as const)('maps %s to %s', (estado, status) => {
    expect(toTipsQuery({ estado, page: 1 }).status).toBe(status);
  });
});

describe('tipsFiltersHref', () => {
  it('is the bare path without filters', () => {
    expect(tipsFiltersHref({ page: 1 })).toBe('/propinas');
  });

  it('round-trips through parseTipsFilters', () => {
    const filters = {
      restaurantId: LOCAL,
      staffId: PERSONA,
      estado: 'pendiente' as const,
      from: '2026-12-01',
      to: '2026-12-07',
      page: 4,
    };
    const query = Object.fromEntries(new URL(tipsFiltersHref(filters), 'http://x').searchParams);
    expect(parseTipsFilters(query)).toEqual(filters);
  });
});

describe('withFilterChange', () => {
  it('returns to page 1 when a filter changes', () => {
    const next = withFilterChange({ page: 5, estado: 'aprobada' }, { restaurantId: LOCAL });
    expect(next).toEqual({ page: 1, estado: 'aprobada', restaurantId: LOCAL });
  });

  it('removes a filter set to undefined', () => {
    const next = withFilterChange({ page: 2, estado: 'aprobada' }, { estado: undefined });
    expect(tipsFiltersHref(next)).toBe('/propinas');
  });
});

describe('countActiveFilters and clearFilters', () => {
  it('counts the five filters, not the page', () => {
    expect(countActiveFilters({ page: 3 })).toBe(0);
    expect(countActiveFilters({ page: 1, estado: 'aprobada', from: '2026-12-01' })).toBe(2);
    expect(countActiveFilters(clearFilters())).toBe(0);
  });
});

describe('hasInvalidDateRange', () => {
  it('flags hasta before desde only', () => {
    expect(hasInvalidDateRange({ page: 1, from: '2026-12-10', to: '2026-12-01' })).toBe(true);
    expect(hasInvalidDateRange({ page: 1, from: '2026-12-01', to: '2026-12-01' })).toBe(false);
    expect(hasInvalidDateRange({ page: 1, from: '2026-12-01' })).toBe(false);
  });
});
