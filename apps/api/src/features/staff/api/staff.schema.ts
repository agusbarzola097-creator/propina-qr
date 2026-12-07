import { z } from 'zod';
import {
  TIP_AMOUNT_LIMITS,
  TIP_CURRENCY,
} from '../domain/reference/tip-amount-limits.reference.js';

const DISPLAY_NAME_MAX = 80;
const AVATAR_URL_MAX = 500;
const PUBLIC_CODE_PATTERN = /^[0-9A-HJKMNP-TV-Z]{10}$/;

const avatarUrlSchema = z
  .url({ protocol: /^https$/ })
  .max(AVATAR_URL_MAX)
  .nullable();
const displayNameSchema = z.string().trim().min(1).max(DISPLAY_NAME_MAX);
const booleanQuerySchema = z.enum(['true', 'false']).transform((value) => value === 'true');

export const staffSchema = z.object({
  id: z.uuid(),
  displayName: z.string(),
  avatarUrl: z.string().nullable(),
  active: z.boolean(),
  publicCode: z.string().regex(PUBLIC_CODE_PATTERN),
  restaurant: z.object({ id: z.uuid(), name: z.string() }),
  createdAt: z.iso.datetime(),
});

export const staffListSchema = z.object({ items: z.array(staffSchema) });
export const staffParamsSchema = z.object({ id: z.uuid() });

export const staffListQuerySchema = z.object({
  restaurantId: z.uuid().optional(),
  active: booleanQuerySchema.optional(),
});

export const createStaffBodySchema = z.object({
  restaurantId: z.uuid(),
  displayName: displayNameSchema,
  avatarUrl: avatarUrlSchema.optional(),
});

export const updateStaffBodySchema = z
  .object({
    restaurantId: z.uuid().optional(),
    displayName: displayNameSchema.optional(),
    avatarUrl: avatarUrlSchema.optional(),
    active: z.boolean().optional(),
  })
  .refine((body) => Object.values(body).some((value) => value !== undefined), {
    message: 'At least one field is required',
  });

// Not constrained to the code format: a malformed code answers 404 like an unknown one.
export const staffByCodeParamsSchema = z.object({ publicCode: z.string().min(1).max(64) });

export const staffByCodeSchema = z.object({
  publicCode: z.string(),
  displayName: z.string(),
  avatarUrl: z.string().nullable(),
  restaurant: z.object({ name: z.string() }),
  currency: z.literal(TIP_CURRENCY),
  amount: z.object({
    minCents: z.literal(TIP_AMOUNT_LIMITS.minCents),
    maxCents: z.literal(TIP_AMOUNT_LIMITS.maxCents),
    suggestedCents: z.array(z.number().int()),
  }),
});
