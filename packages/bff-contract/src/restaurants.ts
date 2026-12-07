import { z } from 'zod';
import { isoDateTimeSchema, requiredText, uuidSchema } from './common.js';

export const restaurantSchema = z.object({
  id: uuidSchema,
  name: z.string(),
  address: z.string(),
  createdAt: isoDateTimeSchema,
});
export type Restaurant = z.infer<typeof restaurantSchema>;

export const restaurantListSchema = z.object({ items: z.array(restaurantSchema) });

export const createRestaurantBodySchema = z.object({
  name: requiredText(120),
  address: requiredText(200),
});
export type CreateRestaurantBody = z.infer<typeof createRestaurantBodySchema>;

export const updateRestaurantBodySchema = z
  .object({ name: requiredText(120), address: requiredText(200) })
  .partial()
  .refine((body) => Object.keys(body).length > 0, { message: 'At least one field is required' });
export type UpdateRestaurantBody = z.infer<typeof updateRestaurantBodySchema>;
