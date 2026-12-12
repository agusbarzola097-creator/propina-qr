import { z } from 'zod';

export const uuidSchema = z.uuid();
export const publicCodeSchema = z.string().regex(/^[0-9A-HJKMNP-TV-Z]{10}$/);
export const isoDateTimeSchema = z.iso.datetime();
/** Earliest day a date filter accepts; the api rejects anything before it with 400. */
export const MIN_DATE_ONLY = '1900-01-01';
export const dateOnlySchema = z.iso
  .date()
  .refine((day) => day >= MIN_DATE_ONLY, `Date must be ${MIN_DATE_ONLY} or later`);
export const currencySchema = z.literal('ARS');
export const centsSchema = z.number().int();

export const restaurantRefSchema = z.object({ id: uuidSchema, name: z.string() });
export type RestaurantRef = z.infer<typeof restaurantRefSchema>;

export const MAX_PAGE_SIZE = 100;
export const DEFAULT_PAGE_SIZE = 20;

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
});

export const paginatedSchema = <Item extends z.ZodType>(item: Item) =>
  z.object({
    items: z.array(item),
    page: z.number().int(),
    pageSize: z.number().int(),
    total: z.number().int(),
  });

// Text fields are trimmed before their length is checked; an empty optional text counts as absent.
export const requiredText = (max: number) => z.string().trim().min(1).max(max);
export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => (value === '' ? undefined : value))
    .optional();

export const idParamsSchema = z.object({ id: uuidSchema });
