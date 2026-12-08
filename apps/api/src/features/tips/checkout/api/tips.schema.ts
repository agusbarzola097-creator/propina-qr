import { z } from 'zod';

const PUBLIC_CODE_MAX = 100;
const MESSAGE_MAX = 140;
const PAYER_NAME_MAX = 60;
const IDEMPOTENCY_KEY_MAX = 255;
const PUBLIC_CODE_PATTERN = /^[0-9A-HJKMNP-TV-Z]{10}$/;

// Trimmed before its length is checked; an empty optional text counts as absent.
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => (value === '' ? undefined : value))
    .optional();

export const createTipHeadersSchema = z.looseObject({
  'idempotency-key': z.string().min(1).max(IDEMPOTENCY_KEY_MAX),
});

// The amount's range is a business rule (422), so only its shape is checked here.
export const createTipBodySchema = z.object({
  publicCode: z.string().trim().min(1).max(PUBLIC_CODE_MAX),
  amountCents: z.number().int(),
  message: optionalText(MESSAGE_MAX),
  payerName: optionalText(PAYER_NAME_MAX),
});

export const createTipResponseSchema = z.object({
  tipId: z.uuid(),
  checkoutUrl: z.url({ protocol: /^https?$/ }),
});

export const tipParamsSchema = z.object({ tipId: z.uuid() });

export const tipResultSchema = z.object({
  tipId: z.uuid(),
  status: z.enum(['pending', 'approved', 'rejected', 'expired']),
  amountCents: z.number().int(),
  currency: z.string().length(3),
  staff: z.object({
    displayName: z.string(),
    publicCode: z.string().regex(PUBLIC_CODE_PATTERN),
  }),
  restaurant: z.object({ name: z.string() }),
  paidAt: z.iso.datetime().nullable(),
});
