import { SESSION_COOKIE_NAME } from '@propina/bff-contract';

// A backslash after the slash is read as another slash by some browsers.
const BACKSLASH_PREFIX = '/' + String.fromCharCode(92);
export const LOGIN_PATH = '/login';
export const SESSION_EXPIRED_REASON = 'sesion-vencida';
export const DEFAULT_LANDING_PATH = '/resumen';

interface LoginHrefOptions {
  readonly expired?: boolean;
  readonly returnTo?: string;
}

// Only same-origin absolute paths are accepted: "//host" and "/\host" would leave the site.
export function safeReturnPath(value: string | null | undefined): string | undefined {
  if (!value?.startsWith('/')) return undefined;
  if (value.startsWith('//') || value.startsWith(BACKSLASH_PREFIX)) return undefined;
  if (value === LOGIN_PATH || value.startsWith(`${LOGIN_PATH}?`)) return undefined;
  return value;
}

export function loginHref({ expired = false, returnTo }: LoginHrefOptions = {}): string {
  const params = new URLSearchParams();
  if (expired) params.set('motivo', SESSION_EXPIRED_REASON);
  const path = safeReturnPath(returnTo);
  if (path) params.set('volver', path);
  const query = params.toString();
  return query ? `${LOGIN_PATH}?${query}` : LOGIN_PATH;
}

export function hasSessionCookie(cookieNames: Iterable<string>): boolean {
  for (const name of cookieNames) if (name === SESSION_COOKIE_NAME) return true;
  return false;
}

// Set by proxy.ts so server reads know which screen asked when the bff answers 401.
export const CURRENT_URL_HEADER = 'x-pq-url';
