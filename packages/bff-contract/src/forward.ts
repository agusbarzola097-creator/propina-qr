import type { ErrorEnvelope } from './error.js';

// What the frontend proxy passes through, each way (architecture.md, Llamadas desde el
// navegador y sesión). Anything else, such as Host or Authorization, stays behind.
const REQUEST_HEADERS = [
  'content-type',
  'cookie',
  'idempotency-key',
  'x-forwarded-for',
  'x-request-id',
];
const RESPONSE_HEADERS = ['content-type', 'content-disposition', 'retry-after', 'cache-control'];
const BODYLESS_METHODS = new Set(['GET', 'HEAD']);
const DEFAULT_TIMEOUT_MS = 10_000;

export interface ForwardOptions {
  /** Base URL of the bff, read at runtime (`BFF_INTERNAL_URL`). */
  readonly baseUrl: string;
  /** The path after `/api`, as the catch-all route receives it, one entry per segment. */
  readonly segments: readonly string[];
  readonly timeoutMs?: number;
}

function jsonError(status: number, code: string, message: string): Response {
  const body: ErrorEnvelope = { error: { code, message } };
  return Response.json(body, { status });
}

// Each segment is encoded on its own, so a decoded "/" or "?" cannot change the path; dot
// segments are refused because the URL parser would resolve them upwards.
function upstreamUrl(request: Request, { baseUrl, segments }: ForwardOptions): URL | undefined {
  if (segments.some((segment) => segment === '.' || segment === '..' || segment === ''))
    return undefined;
  const url = new URL(baseUrl);
  const basePath = url.pathname.replace(/\/+$/, '');
  url.pathname = `${basePath}/${segments.map(encodeURIComponent).join('/')}`;
  url.search = new URL(request.url).search;
  return url;
}

function pickHeaders(source: Headers, names: readonly string[]): Headers {
  const picked = new Headers();
  for (const name of names) {
    const value = source.get(name);
    if (value !== null) picked.set(name, value);
  }
  return picked;
}

function responseHeaders(upstream: Headers): Headers {
  const headers = pickHeaders(upstream, RESPONSE_HEADERS);
  // Several cookies would be merged into one invalid header by get(), so each is appended.
  for (const cookie of upstream.getSetCookie()) headers.append('set-cookie', cookie);
  return headers;
}

/** Relays a browser request from a frontend's `/api/*` route handler to the bff. */
export async function forward(request: Request, options: ForwardOptions): Promise<Response> {
  const url = upstreamUrl(request, options);
  if (!url) return jsonError(404, 'NOT_FOUND', 'Ruta inexistente.');
  const hasBody = !BODYLESS_METHODS.has(request.method);
  try {
    const upstream = await fetch(url, {
      method: request.method,
      headers: pickHeaders(request.headers, REQUEST_HEADERS),
      body: hasBody ? await request.arrayBuffer() : undefined,
      redirect: 'manual',
      signal: AbortSignal.timeout(options.timeoutMs ?? DEFAULT_TIMEOUT_MS),
    });
    return new Response(upstream.body, {
      status: upstream.status,
      headers: responseHeaders(upstream.headers),
    });
  } catch {
    return jsonError(
      502,
      'UPSTREAM_UNAVAILABLE',
      'El servicio no está disponible. Probá de nuevo en un momento.',
    );
  }
}
