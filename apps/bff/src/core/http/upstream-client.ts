import { UpstreamHttpError } from '../errors/upstream-http-error.js';
import { UpstreamUnavailableError } from '../errors/app-error.js';
import { requestContext } from './request-context.js';

const DEFAULT_TIMEOUT_MS = 5_000;

export interface UpstreamClientOptions {
  readonly baseUrl: string;
  readonly internalToken: string;
}

export interface JsonCall {
  readonly method: 'GET' | 'POST' | 'PATCH';
  readonly path: string;
  readonly query?: Record<string, string | number | boolean | undefined>;
  readonly body?: unknown;
  readonly headers?: Record<string, string>;
  readonly timeoutMs?: number;
}

export interface RawCall {
  readonly path: string;
  readonly body: Buffer;
  readonly headers: Record<string, string>;
  readonly timeoutMs?: number;
}

export interface RawResponse {
  readonly status: number;
  readonly contentType: string | undefined;
  readonly body: Buffer;
}

/** The transport to the api: base URL, internal token, request ids, timeouts. */
export class UpstreamClient {
  constructor(private readonly options: UpstreamClientOptions) {}

  async json(call: JsonCall): Promise<unknown> {
    const hasBody = call.body !== undefined;
    const response = await this.send(call.method, this.url(call.path, call.query), {
      headers: { ...(hasBody ? { 'content-type': 'application/json' } : {}), ...call.headers },
      body: hasBody ? JSON.stringify(call.body) : undefined,
      timeoutMs: call.timeoutMs,
    });
    const parsed = parseJson(response.body);
    if (response.status < 200 || response.status >= 300) {
      throw new UpstreamHttpError(response.status, parsed);
    }
    return parsed;
  }

  /** POSTs bytes untouched and returns whatever the api answered, whatever its status. */
  raw(call: RawCall): Promise<RawResponse> {
    return this.send('POST', this.url(call.path), {
      headers: call.headers,
      body: call.body,
      timeoutMs: call.timeoutMs,
    });
  }

  /** Refuses a path the URL parser would rewrite (`..`, `%2E%2E`): the call must reach the route the caller built. */
  private url(path: string, query?: JsonCall['query']): string {
    const base = new URL(this.options.baseUrl);
    const url = new URL(`${this.options.baseUrl}${path}`);
    if (url.pathname !== `${base.pathname.replace(/\/+$/, '')}${path}`) {
      throw new Error('Upstream path was rewritten by URL normalisation');
    }
    for (const [key, value] of Object.entries(query ?? {})) {
      if (value !== undefined) url.searchParams.set(key, String(value));
    }
    return url.toString();
  }

  private async send(
    method: string,
    url: string,
    request: { headers: Record<string, string>; body?: string | Buffer; timeoutMs?: number },
  ): Promise<RawResponse> {
    const context = requestContext.getStore();
    const headers: Record<string, string> = {
      ...request.headers,
      'x-internal-token': this.options.internalToken,
    };
    if (context) headers['x-request-id'] = context.requestId;
    if (context?.actorId) headers['x-actor-id'] = context.actorId;
    try {
      const response = await fetch(url, {
        method,
        headers,
        body: request.body,
        signal: AbortSignal.timeout(request.timeoutMs ?? DEFAULT_TIMEOUT_MS),
        redirect: 'manual',
      });
      return {
        status: response.status,
        contentType: response.headers.get('content-type') ?? undefined,
        body: Buffer.from(await response.arrayBuffer()),
      };
    } catch {
      throw new UpstreamUnavailableError();
    }
  }
}

function parseJson(body: Buffer): unknown {
  if (body.length === 0) return undefined;
  try {
    return JSON.parse(body.toString('utf8'));
  } catch {
    return undefined;
  }
}
