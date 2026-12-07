import { hash } from '@node-rs/argon2';
import { count } from 'drizzle-orm';
import type { Database } from '../../../core/database/database.js';
import { Email } from '../domain/email.value-object.js';
import { adminUsersTable } from './admin-user.model.js';

export async function hasAdminUsers(db: Database): Promise<boolean> {
  const [row] = await db.select({ total: count() }).from(adminUsersTable);
  return (row?.total ?? 0) > 0;
}

export interface SeedAdminInput {
  readonly email: string;
  readonly password: string;
}

export async function seedAdminUser(db: Database, input: SeedAdminInput): Promise<void> {
  await db
    .insert(adminUsersTable)
    .values({ email: Email.normalize(input.email).value, passwordHash: await hash(input.password) })
    .onConflictDoNothing();
}
