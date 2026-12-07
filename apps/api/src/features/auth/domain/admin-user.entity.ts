export interface AdminUser {
  readonly id: string;
  readonly email: string;
  readonly role: 'admin';
  readonly passwordHash: string;
}
