import 'server-only';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { CURRENT_URL_HEADER, loginHref } from '../session/login-href';
import { BffError, isBffError, networkError } from './error';
import { parseResponse, type ResponseSchema } from './parse-response';

const REQUEST_TIMEOUT_MS = 10_000;

export type BffQuery = Readonly<Record<string, string | number | undefined>>;

function baseUrl(): string {
  const url = process.env.BFF_INTERNAL_URL;
  if (!url) throw new Error('BFF_INTERNAL_URL is not set');
  return url.replace(/\/+$/, '');
}

function buildUrl(path: string, query: BffQuery): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== '') params.set(key, String(value));
  }
  const search = params.toString();
  return `${baseUrl()}${path}${search ? `?${search}` : ''}`;
}

async function fetchBff(path: string, query: BffQuery, cookie: string | null): Promise<Response> {
  const url = buildUrl(path, query);
  try {
    return await fetch(url, {
      headers: cookie ? { cookie } : {},
      cache: 'no-store',
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    throw networkError();
  }
}

/** Reads one bff route from a Server Component, forwarding the incoming session cookie. */
export async function bffGet<T>(
  path: string,
  schema: ResponseSchema<T>,
  query: BffQuery = {},
): Promise<T> {
  const incoming = await headers();
  try {
    return await parseResponse(await fetchBff(path, query, incoming.get('cookie')), schema);
  } catch (error) {
    if (isBffError(error) && error.isUnauthenticated) {
      redirect(
        loginHref({ expired: true, returnTo: incoming.get(CURRENT_URL_HEADER) ?? undefined }),
      );
    }
    throw error instanceof BffError ? error : networkError();
  }
}
