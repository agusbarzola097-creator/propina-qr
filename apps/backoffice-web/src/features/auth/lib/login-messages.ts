import { isBffError } from '@/shared/bff/error';
import { t } from '@/i18n';

export interface LoginFieldErrors {
  readonly email?: string;
  readonly password?: string;
}

export function validateLogin(email: string, password: string): LoginFieldErrors {
  return {
    ...(email.trim() === '' ? { email: t.auth.emailRequired } : {}),
    ...(password === '' ? { password: t.auth.passwordRequired } : {}),
  };
}

const DEFAULT_RETRY_SECONDS = 60;

export type LoginFailure =
  | { readonly kind: 'credentials'; readonly message: string }
  | { readonly kind: 'rate-limited'; readonly retryAfterSeconds: number }
  | { readonly kind: 'unavailable'; readonly message: string };

export function describeLoginFailure(error: unknown): LoginFailure {
  if (isBffError(error)) {
    if (error.status === 401) return { kind: 'credentials', message: t.auth.invalidCredentials };
    if (error.status === 429) {
      return {
        kind: 'rate-limited',
        retryAfterSeconds: error.retryAfterSeconds ?? DEFAULT_RETRY_SECONDS,
      };
    }
  }
  return { kind: 'unavailable', message: t.auth.loginUnavailable };
}
