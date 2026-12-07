import { z } from 'zod';

const NAME_MAX = 120;
const ADDRESS_MAX = 200;

export const restaurantSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  address: z.string(),
  createdAt: z.iso.datetime(),
});

export const restaurantParamsSchema = z.object({ id: z.uuid() });

export const createRestaurantBodySchema = z.object({
  name: z.string().trim().min(1).max(NAME_MAX),
  address: z.string().trim().min(1).max(ADDRESS_MAX),
});

export const updateRestaurantBodySchema = z
  .object({
    name: z.string().trim().min(1).max(NAME_MAX).optional(),
    address: z.string().trim().min(1).max(ADDRESS_MAX).optional(),
  })
  .refine((body) => body.name !== undefined || body.address !== undefined, {
    message: 'At least one of name or address is required',
  });

export const restaurantListSchema = z.object({ items: z.array(restaurantSchema) });

export type RestaurantResponse = z.infer<typeof restaurantSchema>;
