import { z } from 'zod';
import { TIP_STATUSES } from '../domain/entities/tip-list-item.entity.js';

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;

const MIN_YEAR = 1900;
const YEAR_LENGTH = 4;

// Postgres rejects year 0000 with a 500; the lower bound turns it into a 400.
const dayQuery = z.iso
  .date()
  .refine(
    (day) => Number(day.slice(0, YEAR_LENGTH)) >= MIN_YEAR,
    `Year must be ${MIN_YEAR} or later`,
  );

export const tipsQuerySchema = z.object({
  restaurantId: z.uuid().optional(),
  staffId: z.uuid().optional(),
  status: z.enum(TIP_STATUSES).optional(),
  from: dayQuery.optional(),
  to: dayQuery.optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
});

export const tipItemSchema = z.object({
  id: z.uuid(),
  status: z.enum(TIP_STATUSES),
  amountCents: z.number().int(),
  currency: z.string(),
  message: z.string().nullable(),
  payerName: z.string().nullable(),
  staff: z.object({ id: z.uuid(), displayName: z.string() }),
  restaurant: z.object({ id: z.uuid(), name: z.string() }),
  providerPaymentId: z.string().nullable(),
  createdAt: z.iso.datetime(),
  paidAt: z.iso.datetime().nullable(),
});

export const tipsPageSchema = z.object({
  items: z.array(tipItemSchema),
  page: z.number().int(),
  pageSize: z.number().int(),
  total: z.number().int(),
});

export const summaryQuerySchema = z.object({ from: dayQuery, to: dayQuery });

const restaurantRefSchema = z.object({ id: z.uuid(), name: z.string() });

export const summarySchema = z.object({
  from: z.string(),
  to: z.string(),
  currency: z.literal('ARS'),
  totalCents: z.number().int(),
  approvedCount: z.number().int(),
  byRestaurant: z.array(
    z.object({
      restaurant: restaurantRefSchema,
      totalCents: z.number().int(),
      approvedCount: z.number().int(),
    }),
  ),
  byStaff: z.array(
    z.object({
      staff: z.object({ id: z.uuid(), displayName: z.string(), active: z.boolean() }),
      restaurant: restaurantRefSchema,
      totalCents: z.number().int(),
      approvedCount: z.number().int(),
    }),
  ),
});
