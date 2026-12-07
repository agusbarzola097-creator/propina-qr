export interface PasswordHasher {
  verify(passwordHash: string, password: string): Promise<boolean>;
}
