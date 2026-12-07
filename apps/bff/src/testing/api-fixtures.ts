// The only place that says what the api answers in tests. Each shape follows
// docs/contracts/bff-api.md and bff-public.md, so a contract check against the real api can load this file.

export const IDS = {
  admin: '5d0c1b0e-6f53-4c6c-9f3a-1d2b3c4d5e6f',
  restaurant: '8a6b1c2d-3e4f-4a5b-8c6d-7e8f9a0b1c2d',
  staff: '2f1e0d9c-8b7a-4695-a4b3-c2d1e0f9a8b7',
  tip: '0b5f2a9e-3c1d-4f7a-9a51-6f0d2b8e4c11',
  missing: '11111111-1111-4111-8111-111111111111',
  idempotencyKey: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
} as const;

export const ADMIN_EMAIL = 'admin@example.com';
export const ADMIN_PASSWORD = 'correct horse battery staple';
export const PUBLIC_CODE = '7KQ2M9XH4P';
export const UNKNOWN_PUBLIC_CODE = 'ZZZZZZZZZZ';

export const apiAdmin = { id: IDS.admin, email: ADMIN_EMAIL, role: 'admin' } as const;

export const apiRestaurant = {
  id: IDS.restaurant,
  name: 'Bar Central',
  address: 'Av. Corrientes 1234, CABA',
  createdAt: '2026-12-01T12:00:00.000Z',
};

/** What the api sends for staff: no `initials`, no `tipUrl`. */
export const apiStaff = {
  id: IDS.staff,
  displayName: 'Ana Pérez',
  avatarUrl: null,
  active: true,
  publicCode: PUBLIC_CODE,
  restaurant: { id: IDS.restaurant, name: 'Bar Central' },
  createdAt: '2026-12-01T12:00:00.000Z',
};

/** What the api sends for `GET /v1/staff/by-code/{publicCode}`: no `initials`. */
export const apiPublicStaff = {
  publicCode: PUBLIC_CODE,
  displayName: 'Ana Pérez',
  avatarUrl: 'https://example.com/ana.jpg',
  restaurant: { name: 'Bar Central' },
  currency: 'ARS',
  amount: { minCents: 10000, maxCents: 10000000, suggestedCents: [100000, 200000, 500000] },
};

export const apiCreatedTip = {
  tipId: IDS.tip,
  checkoutUrl: 'https://pay.example.test/checkout/pay_8fK2',
};

export const apiTipResult = {
  tipId: IDS.tip,
  status: 'approved',
  amountCents: 200000,
  currency: 'ARS',
  staff: { displayName: 'Ana Pérez', publicCode: PUBLIC_CODE },
  restaurant: { name: 'Bar Central' },
  paidAt: '2026-12-07T15:04:05.000Z',
};

export const apiAdminTip = {
  id: IDS.tip,
  status: 'approved',
  amountCents: 200000,
  currency: 'ARS',
  message: '¡Gracias!',
  payerName: 'Juan',
  staff: { id: IDS.staff, displayName: 'Ana Pérez' },
  restaurant: { id: IDS.restaurant, name: 'Bar Central' },
  providerPaymentId: 'pay_8fK2',
  createdAt: '2026-12-07T15:00:00.000Z',
  paidAt: '2026-12-07T15:04:05.000Z',
};

export const apiTipPage = { items: [apiAdminTip], page: 1, pageSize: 20, total: 1 };

export const apiSummary = {
  from: '2026-12-01',
  to: '2026-12-31',
  currency: 'ARS',
  totalCents: 200000,
  approvedCount: 1,
  byRestaurant: [
    {
      restaurant: { id: IDS.restaurant, name: 'Bar Central' },
      totalCents: 200000,
      approvedCount: 1,
    },
  ],
  byStaff: [
    {
      staff: { id: IDS.staff, displayName: 'Ana Pérez', active: true },
      restaurant: { id: IDS.restaurant, name: 'Bar Central' },
      totalCents: 200000,
      approvedCount: 1,
    },
  ],
};

export const apiError = (
  code: string,
  message = code,
  details?: { path: string; message: string }[],
) => ({
  error: { code, message, ...(details ? { details } : {}) },
});
