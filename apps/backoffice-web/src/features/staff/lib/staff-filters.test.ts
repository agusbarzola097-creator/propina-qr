import { describe, expect, it } from 'vitest';
import {
  activeFlag,
  hasStaffFilters,
  parseStaffFilters,
  showAllStaffHref,
  staffFiltersHref,
} from './staff-filters';

const RESTAURANT = '0b5f2a9e-3c1d-4f7a-9a51-6f0d2b8e4c11';

describe('parseStaffFilters', () => {
  it('defaults to active staff in every restaurant', () => {
    expect(parseStaffFilters({})).toEqual({ restaurantId: undefined, status: 'activos' });
  });

  it('reads local and estado', () => {
    expect(parseStaffFilters({ local: RESTAURANT, estado: 'inactivos' })).toEqual({
      restaurantId: RESTAURANT,
      status: 'inactivos',
    });
  });

  it('drops values it does not know', () => {
    expect(parseStaffFilters({ local: 'nope', estado: 'xyz' })).toEqual({
      restaurantId: undefined,
      status: 'activos',
    });
  });
});

describe('activeFlag', () => {
  it('maps the status to the bff query', () => {
    expect(activeFlag('activos')).toBe(true);
    expect(activeFlag('inactivos')).toBe(false);
    expect(activeFlag('todos')).toBeUndefined();
  });
});

describe('staffFiltersHref', () => {
  it('leaves the defaults out of the URL', () => {
    expect(staffFiltersHref({ status: 'activos' })).toBe('/personal');
  });

  it('writes the chosen filters', () => {
    expect(staffFiltersHref({ restaurantId: RESTAURANT, status: 'todos' })).toBe(
      `/personal?local=${RESTAURANT}&estado=todos`,
    );
  });
});

describe('hasStaffFilters', () => {
  it('is false only for "todos" without a restaurant', () => {
    expect(hasStaffFilters({ status: 'todos' })).toBe(false);
    expect(hasStaffFilters({ status: 'activos' })).toBe(true);
    expect(hasStaffFilters({ status: 'todos', restaurantId: RESTAURANT })).toBe(true);
  });
});

describe('showAllStaffHref', () => {
  it('clears the filters back to the default view', () => {
    expect(showAllStaffHref({ restaurantId: RESTAURANT, status: 'activos' })).toBe('/personal');
    expect(showAllStaffHref({ status: 'inactivos' })).toBe('/personal');
    expect(showAllStaffHref({ restaurantId: RESTAURANT, status: 'todos' })).toBe('/personal');
  });

  it('widens to everyone when already on the default view', () => {
    expect(showAllStaffHref({ status: 'activos' })).toBe('/personal?estado=todos');
  });
});
