import { z } from 'zod';
import { uuidSchema } from './common.js';

export const SESSION_COOKIE_NAME = 'pq_session';

export const adminSchema = z.object({
  id: uuidSchema,
  email: z.string(),
  role: z.literal('admin'),
});
export type Admin = z.infer<typeof adminSchema>;

export const loginBodySchema = z.object({
  email: z.string().min(1).max(320),
  password: z.string().min(1).max(1024),
});
export type LoginBody = z.infer<typeof loginBodySchema>;

export const adminResponseSchema = z.object({ admin: adminSchema });
export type AdminResponse = z.infer<typeof adminResponseSchema>;
