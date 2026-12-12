import { SESSION_COOKIE_NAME } from '@propina/bff-contract';

export const LOGIN_PATH = '/login';
export const SESSION_EXPIRED_REASON = 'sesion-vencida';
export const DEFAULT_LANDING_PATH = '/resumen';

interface LoginHrefOptions {
  readonly expired?: boolean;
  readonly returnTo?: string;
}

const PARSE_BASE = 'http://return-path.invalid';
const BACKSLASH_CODE = 92;
const LAST_CONTROL_CODE = 31;
const DELETE_CODE = 127;

// Browsers strip tabs and newlines from a URL and read a backslash as "/", so none may survive.
function hasUnsafeChar(value: string): boolean {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code <= LAST_CONTROL_CODE || code === DELETE_CODE || code === BACKSLASH_CODE) return true;
  }
  return false;
}

function decodedOrSelf(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

// Dot segments can resolve "/.//host" to "//host", which a browser reads as another site.
function isLocalPath(value: string): boolean {
  if (!value.startsWith('/') || value.startsWith('//') || hasUnsafeChar(value)) return false;
  try {
    const url = new URL(value, PARSE_BASE);
    return url.origin === PARSE_BASE && !url.pathname.startsWith('//');
  } catch {
    return false;
  }
}

// Only same-origin absolute paths are accepted, checked as written and once decoded (the value
// travels through a query string, and a decoded "/%09/host" would leave the site).
export function safeReturnPath(value: string | null | undefined): string | undefined {
  if (!value || !isLocalPath(value) || !isLocalPath(decodedOrSelf(value))) return undefined;
  const { pathname } = new URL(value, PARSE_BASE);
  return pathname === LOGIN_PATH ? undefined : value;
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
