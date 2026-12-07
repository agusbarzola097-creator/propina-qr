import type { FastifyPluginAsync } from 'fastify';
import type { Database } from '../../core/database/database.js';
import { AuthController } from './api/auth.controller.js';
import { authRoutes } from './api/routes.js';
import { Argon2PasswordHasher } from './data/repositories/argon2-password-hasher.repository.js';
import { PgAdminUserRepository } from './data/repositories/pg-admin-user.repository.js';
import { VerifyAdminCredentialsUseCase } from './domain/verify-admin-credentials.use-case.js';

export function createAuth({ db }: { db: Database }): FastifyPluginAsync {
  const useCase = new VerifyAdminCredentialsUseCase(
    new PgAdminUserRepository(db),
    new Argon2PasswordHasher(),
  );
  return authRoutes(new AuthController(useCase));
}
