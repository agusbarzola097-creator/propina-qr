import type { z } from 'zod';
import type { VerifyAdminCredentialsUseCase } from '../domain/verify-admin-credentials.use-case.js';
import type { verifyCredentialsBodySchema } from './auth.schema.js';

export class AuthController {
  constructor(private readonly verifyCredentials: VerifyAdminCredentialsUseCase) {}

  verify(body: z.infer<typeof verifyCredentialsBodySchema>) {
    return this.verifyCredentials.execute(body);
  }
}
