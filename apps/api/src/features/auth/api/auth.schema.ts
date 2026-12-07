import { z } from 'zod';

const EMAIL_MAX = 254;
const PASSWORD_MAX = 1024;

export const verifyCredentialsBodySchema = z.object({
  email: z.string().min(1).max(EMAIL_MAX),
  password: z.string().min(1).max(PASSWORD_MAX),
});

export const verifyCredentialsResponseSchema = z.object({
  admin: z.object({ id: z.uuid(), email: z.string(), role: z.literal('admin') }),
});
