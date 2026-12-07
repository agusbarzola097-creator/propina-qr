import { z } from 'zod';
import {
  isoDateTimeSchema,
  publicCodeSchema,
  requiredText,
  restaurantRefSchema,
  uuidSchema,
} from './common.js';

const MAX_AVATAR_URL_LENGTH = 500;

export const staffSchema = z.object({
  id: uuidSchema,
  displayName: z.string(),
  initials: z.string(),
  avatarUrl: z.string().nullable(),
  active: z.boolean(),
  publicCode: publicCodeSchema,
  tipUrl: z.string(),
  restaurant: restaurantRefSchema,
  createdAt: isoDateTimeSchema,
});
export type Staff = z.infer<typeof staffSchema>;

export const staffListSchema = z.object({ items: z.array(staffSchema) });

const avatarUrlSchema = z
  .url()
  .max(MAX_AVATAR_URL_LENGTH)
  .refine((value) => value.startsWith('https://'), { message: 'Must be an https URL' })
  .nullable();

export const listStaffQuerySchema = z.object({
  restaurantId: uuidSchema.optional(),
  active: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional(),
});
export type ListStaffQuery = z.infer<typeof listStaffQuerySchema>;

export const createStaffBodySchema = z.object({
  restaurantId: uuidSchema,
  displayName: requiredText(80),
  avatarUrl: avatarUrlSchema.optional(),
});
export type CreateStaffBody = z.infer<typeof createStaffBodySchema>;

export const updateStaffBodySchema = z
  .object({
    restaurantId: uuidSchema,
    displayName: requiredText(80),
    avatarUrl: avatarUrlSchema,
    active: z.boolean(),
  })
  .partial()
  .refine((body) => Object.keys(body).length > 0, { message: 'At least one field is required' });
export type UpdateStaffBody = z.infer<typeof updateStaffBodySchema>;

export const QR_FORMATS = ['png', 'svg'] as const;
export const qrFormatSchema = z.enum(QR_FORMATS);
export type QrFormat = z.infer<typeof qrFormatSchema>;

export const qrQuerySchema = z.object({
  format: qrFormatSchema.default('png'),
  download: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .default(false),
});
