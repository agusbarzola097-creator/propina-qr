import { isBffError } from '@/shared/bff/error';

export const EMAIL_REQUIRED = 'Ingresá tu email.';
export const PASSWORD_REQUIRED = 'Ingresá tu contraseña.';
export const INVALID_CREDENTIALS = 'El email o la contraseña no son correctos.';
export const SESSION_EXPIRED = 'Tu sesión venció. Ingresá de nuevo.';
// Not drawn in the spec (network or server failure on sign-in); closest to its generic wording.
export const LOGIN_UNAVAILABLE = 'No pudimos ingresar. Probá de nuevo en un momento.';

export interface LoginFieldErrors {
  readonly email?: string;
  readonly password?: string;
}

export function validateLogin(email: string, password: string): LoginFieldErrors {
  return {
    ...(email.trim() === '' ? { email: EMAIL_REQUIRED } : {}),
    ...(password === '' ? { password: PASSWORD_REQUIRED } : {}),
  };
}

export function tooManyAttempts(seconds: number): string {
  const unit = seconds === 1 ? 'segundo' : 'segundos';
  return `Hiciste muchos intentos. Probá de nuevo en ${seconds} ${unit}.`;
}

const DEFAULT_RETRY_SECONDS = 60;

export type LoginFailure =
  | { readonly kind: 'credentials'; readonly message: string }
  | { readonly kind: 'rate-limited'; readonly retryAfterSeconds: number }
  | { readonly kind: 'unavailable'; readonly message: string };

export function describeLoginFailure(error: unknown): LoginFailure {
  if (isBffError(error)) {
    if (error.status === 401) return { kind: 'credentials', message: INVALID_CREDENTIALS };
    if (error.status === 429) {
      return {
        kind: 'rate-limited',
        retryAfterSeconds: error.retryAfterSeconds ?? DEFAULT_RETRY_SECONDS,
      };
    }
  }
  return { kind: 'unavailable', message: LOGIN_UNAVAILABLE };
}
