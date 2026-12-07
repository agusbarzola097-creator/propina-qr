import { z } from 'zod';
import {
  centsSchema,
  currencySchema,
  isoDateTimeSchema,
  optionalText,
  publicCodeSchema,
  uuidSchema,
} from './common.js';

export const publicStaffSchema = z.object({
  publicCode: publicCodeSchema,
  displayName: z.string(),
  initials: z.string(),
  avatarUrl: z.string().nullable(),
  restaurant: z.object({ name: z.string() }),
  currency: currencySchema,
  amount: z.object({
    minCents: centsSchema,
    maxCents: centsSchema,
    suggestedCents: z.array(centsSchema),
  }),
});
export type PublicStaff = z.infer<typeof publicStaffSchema>;

export const publicStaffParamsSchema = z.object({ publicCode: z.string().min(1) });

export const createTipHeadersSchema = z.looseObject({ 'idempotency-key': uuidSchema });

export const createTipBodySchema = z.object({
  publicCode: z.string().min(1),
  amountCents: centsSchema,
  message: optionalText(140),
  payerName: optionalText(60),
});
export type CreateTipBody = z.infer<typeof createTipBodySchema>;

export const createTipResponseSchema = z.object({
  tipId: uuidSchema,
  checkoutUrl: z.string().min(1),
});
export type CreateTipResponse = z.infer<typeof createTipResponseSchema>;

export const tipStatusSchema = z.enum(['pending', 'approved', 'rejected', 'expired']);
export type TipStatus = z.infer<typeof tipStatusSchema>;

export const tipResultParamsSchema = z.object({ tipId: uuidSchema });

export const tipResultSchema = z.object({
  tipId: uuidSchema,
  status: tipStatusSchema,
  amountCents: centsSchema,
  currency: currencySchema,
  staff: z.object({ displayName: z.string(), publicCode: publicCodeSchema }),
  restaurant: z.object({ name: z.string() }),
  paidAt: isoDateTimeSchema.nullable(),
});
export type TipResult = z.infer<typeof tipResultSchema>;
