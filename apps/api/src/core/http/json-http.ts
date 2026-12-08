export class HttpRequestError extends Error {
  constructor(
    message: string,
    readonly status?: number,
    options?: { cause?: unknown },
  ) {
    super(message, options);
    this.name = 'HttpRequestError';
  }
}

export interface JsonRequest {
  readonly url: string;
  readonly method: 'GET' | 'POST';
  readonly headers?: Readonly<Record<string, string>>;
  readonly body?: unknown;
  readonly timeoutMs: number;
}

// Any transport failure, timeout or non-2xx becomes an HttpRequestError that carries no
// request headers, so a caller can log it without leaking an API key. The response body is
// not attached either: it comes from a third party.
export async function requestJson(request: JsonRequest): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(request.url, {
      method: request.method,
      headers: {
        ...(request.body === undefined ? {} : { 'content-type': 'application/json' }),
        ...request.headers,
      },
      ...(request.body === undefined ? {} : { body: JSON.stringify(request.body) }),
      redirect: 'error',
      signal: AbortSignal.timeout(request.timeoutMs),
    });
  } catch (error) {
    throw new HttpRequestError(`${request.method} request failed`, undefined, { cause: error });
  }
  if (!response.ok) {
    await response.body?.cancel();
    throw new HttpRequestError(`${request.method} answered ${response.status}`, response.status);
  }
  try {
    return await response.json();
  } catch (error) {
    throw new HttpRequestError('response is not JSON', response.status, { cause: error });
  }
}

// Plain concatenation, as the contracts write it: `new URL(path, base)` would drop a path
// the base already has.
export function joinUrl(base: string, path: string): string {
  return `${base.replace(/\/+$/, '')}${path}`;
}
