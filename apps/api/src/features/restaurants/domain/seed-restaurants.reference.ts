export interface SeedRestaurant {
  readonly id: string;
  readonly name: string;
  readonly address: string;
}

// Fixed ids let the staff seed point at them and keep the demo data stable across deploys.
export const SEED_RESTAURANTS: readonly SeedRestaurant[] = [
  {
    id: '3f6c1b52-8a47-4d1e-9c3a-5b2e7d9a1f01',
    name: 'Bar Central',
    address: 'Av. Corrientes 1234, CABA',
  },
  {
    id: '9d2a7e64-1b3c-4f58-8e0d-6a4c2b7f3e02',
    name: 'Parrilla del Sur',
    address: 'Defensa 850, San Telmo, CABA',
  },
];
