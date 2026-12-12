import type { Staff } from '@propina/bff-contract';
import { describe, expect, it } from 'vitest';
import { personOptions, restaurantChangePatch } from './filter-options';

const R1 = '0b5f2a9e-3c1d-4f7a-9a51-6f0d2b8e4c11';
const R2 = '1c6a3b0f-4d2e-4a8b-8b62-7a1e3c9f5d22';

function person(id: string, displayName: string, restaurantId: string, active = true): Staff {
  return {
    id,
    displayName,
    initials: 'XX',
    avatarUrl: null,
    active,
    publicCode: '7KQ2M9XH4P',
    tipUrl: 'https://tip.example/t/7KQ2M9XH4P',
    restaurant: { id: restaurantId, name: 'Local' },
    createdAt: '2026-12-01T12:00:00.000Z',
  };
}

const staff = [person('a', 'Ana', R1), person('b', 'Beto', R2, false)];

describe('personOptions', () => {
  it('lists everyone without a restaurant, marking inactive people', () => {
    expect(personOptions(staff)).toEqual([
      { id: 'a', label: 'Ana' },
      { id: 'b', label: 'Beto (inactivo)' },
    ]);
  });

  it('keeps only the restaurant staff', () => {
    expect(personOptions(staff, R2)).toEqual([{ id: 'b', label: 'Beto (inactivo)' }]);
  });
});

describe('restaurantChangePatch', () => {
  it('clears a person from another restaurant', () => {
    expect(restaurantChangePatch(staff, 'a', R2)).toEqual({ restaurantId: R2, staffId: undefined });
  });

  it('keeps a person who belongs to the new restaurant', () => {
    expect(restaurantChangePatch(staff, 'a', R1)).toEqual({ restaurantId: R1 });
  });

  it('keeps the person when the restaurant filter is removed', () => {
    expect(restaurantChangePatch(staff, 'a', undefined)).toEqual({ restaurantId: undefined });
  });
});
