import type { Database } from '../../../core/database/database.js';
import { SEED_RESTAURANTS } from '../../restaurants/domain/seed-restaurants.reference.js';
import { staffTable } from './staff.model.js';

export interface SeedStaff {
  readonly id: string;
  readonly restaurantId: string;
  readonly displayName: string;
  readonly publicCode: string;
}

const [central, sur] = SEED_RESTAURANTS;
if (!central || !sur) throw new Error('seed restaurants are missing');

// Fixed public codes keep the sample QRs valid between deploys.
export const SEED_STAFF: readonly SeedStaff[] = [
  {
    id: '5a1e9c30-2d74-4b86-a1f3-7c8d0e4b9a11',
    restaurantId: central.id,
    displayName: 'Ana Pérez',
    publicCode: '7KQ2M9XH4P',
  },
  {
    id: '6b2f0d41-3e85-4c97-b2a4-8d9e1f5c0b12',
    restaurantId: central.id,
    displayName: 'Bruno Gómez',
    publicCode: 'MZ3H8V1D6R',
  },
  {
    id: '7c301e52-4f96-4da8-83b5-9e0f2a6d1c13',
    restaurantId: sur.id,
    displayName: 'Carla Díaz',
    publicCode: 'P5W9E2KT7A',
  },
  {
    id: '8d412f63-50a7-4eb9-94c6-af103b7e2d14',
    restaurantId: sur.id,
    displayName: 'Diego Romero',
    publicCode: 'G8C4X6NB0F',
  },
];

export async function seedStaff(db: Database): Promise<void> {
  await db
    .insert(staffTable)
    .values([...SEED_STAFF])
    .onConflictDoNothing();
}
