import { errorEnvelopeSchema } from '@propina/bff-contract';

const REQUEST_TIMEOUT_MS = 10_000;

export type BffReply =
  | { kind: 'response'; status: number; body: unknown; retryAfterSeconds: number | undefined }
  | { kind: 'unreachable' };

export interface BffRequestInit {
  method?: 'GET' | 'POST';
  headers?: Record<string, string>;
  body?: unknown;
  signal?: AbortSignal;
}

function parseRetryAfter(value: string | null): number | undefined {
  if (value === null) return undefined;
  const seconds = Number.parseInt(value, 10);
  return Number.isFinite(seconds) && seconds >= 0 ? seconds : undefined;
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return undefined;
  }
}

/** One request to the bff, from the server (its private URL) or the browser (`/api`). It never
 *  throws: a network failure or a timeout is `unreachable`, and the caller maps the rest. */
export async function bffRequest(
  baseUrl: string,
  path: string,
  init: BffRequestInit = {},
): Promise<BffReply> {
  const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
  const signal = init.signal ? AbortSignal.any([init.signal, timeout]) : timeout;
  const hasBody = init.body !== undefined;
  try {
    const response = await fetch(`${baseUrl.replace(/\/+$/, '')}${path}`, {
      method: init.method ?? 'GET',
      headers: {
        ...(hasBody ? { 'content-type': 'application/json' } : {}),
        ...init.headers,
      },
      body: hasBody ? JSON.stringify(init.body) : undefined,
      cache: 'no-store',
      signal,
    });
    return {
      kind: 'response',
      status: response.status,
      body: await readJson(response),
      retryAfterSeconds: parseRetryAfter(response.headers.get('retry-after')),
    };
  } catch {
    return { kind: 'unreachable' };
  }
}

/** The `error.code` of the bff's error envelope, when the body is one. */
export function errorCodeOf(body: unknown): string | undefined {
  const parsed = errorEnvelopeSchema.safeParse(body);
  return parsed.success ? parsed.data.error.code : undefined;
}
