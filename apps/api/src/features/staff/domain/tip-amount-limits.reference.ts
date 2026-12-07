// What tip-web shows next to a staff member; the api enforces the range when a tip is created.
export const TIP_AMOUNT_LIMITS = {
  minCents: 10_000,
  maxCents: 10_000_000,
  suggestedCents: [100_000, 200_000, 500_000],
} as const;

export const TIP_CURRENCY = 'ARS';
