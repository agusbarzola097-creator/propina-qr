import { z } from 'zod';
import {
  centsSchema,
  currencySchema,
  dateOnlySchema,
  isoDateTimeSchema,
  paginatedSchema,
  paginationQuerySchema,
  restaurantRefSchema,
  uuidSchema,
} from './common.js';
import { tipStatusSchema } from './tip.js';

export const adminTipSchema = z.object({
  id: uuidSchema,
  status: tipStatusSchema,
  amountCents: centsSchema,
  currency: currencySchema,
  message: z.string().nullable(),
  payerName: z.string().nullable(),
  staff: z.object({ id: uuidSchema, displayName: z.string() }),
  restaurant: restaurantRefSchema,
  providerPaymentId: z.string().nullable(),
  createdAt: isoDateTimeSchema,
  paidAt: isoDateTimeSchema.nullable(),
});
export type AdminTip = z.infer<typeof adminTipSchema>;

export const adminTipPageSchema = paginatedSchema(adminTipSchema);
export type AdminTipPage = z.infer<typeof adminTipPageSchema>;

export const listTipsQuerySchema = paginationQuerySchema.extend({
  restaurantId: uuidSchema.optional(),
  staffId: uuidSchema.optional(),
  status: tipStatusSchema.optional(),
  from: dateOnlySchema.optional(),
  to: dateOnlySchema.optional(),
});
export type ListTipsQuery = z.infer<typeof listTipsQuerySchema>;

export const summaryQuerySchema = z.object({ from: dateOnlySchema, to: dateOnlySchema });
export type SummaryQuery = z.infer<typeof summaryQuerySchema>;

export const summarySchema = z.object({
  from: dateOnlySchema,
  to: dateOnlySchema,
  currency: currencySchema,
  totalCents: centsSchema,
  approvedCount: z.number().int(),
  byRestaurant: z.array(
    z.object({
      restaurant: restaurantRefSchema,
      totalCents: centsSchema,
      approvedCount: z.number().int(),
    }),
  ),
  byStaff: z.array(
    z.object({
      staff: z.object({ id: uuidSchema, displayName: z.string(), active: z.boolean() }),
      restaurant: restaurantRefSchema,
      totalCents: centsSchema,
      approvedCount: z.number().int(),
    }),
  ),
});
export type Summary = z.infer<typeof summarySchema>;
