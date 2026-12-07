import { createServer, type IncomingHttpHeaders, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import {
  ADMIN_EMAIL,
  ADMIN_PASSWORD,
  IDS,
  PUBLIC_CODE,
  UNKNOWN_PUBLIC_CODE,
  apiAdmin,
  apiCreatedTip,
  apiError,
  apiPublicStaff,
  apiRestaurant,
  apiStaff,
  apiSummary,
  apiTipPage,
  apiTipResult,
} from './api-fixtures.js';
import { TEST_INTERNAL_TOKEN } from './test-config.js';

export interface FakeApiRequest {
  readonly method: string;
  readonly url: string;
  readonly headers: IncomingHttpHeaders;
  readonly body: Buffer;
}

export interface FakeApiResponse {
  readonly status: number;
  readonly body?: unknown;
  readonly contentType?: string;
}

type Handler = (request: FakeApiRequest) => FakeApiResponse;

export interface FakeApi {
  readonly url: string;
  readonly requests: FakeApiRequest[];
  /** Replaces the answer for one `METHOD /path` (no query) until the test ends. */
  on(route: string, handler: Handler | FakeApiResponse): void;
  close(): Promise<void>;
}

const ok = (body: unknown, status = 200): FakeApiResponse => ({ status, body });

function defaultRoutes(): Record<string, Handler> {
  return {
    [`GET /v1/staff/by-code/${PUBLIC_CODE}`]: () => ok(apiPublicStaff),
    [`GET /v1/staff/by-code/${UNKNOWN_PUBLIC_CODE}`]: () => ({
      status: 404,
      body: apiError('STAFF_NOT_FOUND'),
    }),
    'POST /v1/tips': () => ok(apiCreatedTip, 201),
    [`GET /v1/tips/${IDS.tip}`]: () => ok(apiTipResult),
    [`GET /v1/tips/${IDS.missing}`]: () => ({ status: 404, body: apiError('TIP_NOT_FOUND') }),
    'POST /v1/admin/auth/verify': ({ body }) => {
      const { email, password } = JSON.parse(body.toString('utf8')) as Record<string, string>;
      return email === ADMIN_EMAIL && password === ADMIN_PASSWORD
        ? ok({ admin: apiAdmin })
        : { status: 401, body: apiError('INVALID_CREDENTIALS') };
    },
    'GET /v1/admin/restaurants': () => ok({ items: [apiRestaurant] }),
    [`GET /v1/admin/restaurants/${IDS.restaurant}`]: () => ok(apiRestaurant),
    [`GET /v1/admin/restaurants/${IDS.missing}`]: () => ({
      status: 404,
      body: apiError('RESTAURANT_NOT_FOUND'),
    }),
    'POST /v1/admin/restaurants': () => ok(apiRestaurant, 201),
    [`PATCH /v1/admin/restaurants/${IDS.restaurant}`]: () => ok(apiRestaurant),
    'GET /v1/admin/staff': () => ok({ items: [apiStaff] }),
    [`GET /v1/admin/staff/${IDS.staff}`]: () => ok(apiStaff),
    [`GET /v1/admin/staff/${IDS.missing}`]: () => ({
      status: 404,
      body: apiError('STAFF_NOT_FOUND'),
    }),
    'POST /v1/admin/staff': () => ok(apiStaff, 201),
    [`PATCH /v1/admin/staff/${IDS.staff}`]: () => ok(apiStaff),
    'GET /v1/admin/tips': () => ok(apiTipPage),
    'GET /v1/admin/summary': () => ok(apiSummary),
    'POST /webhooks/mock-pay': () => ({ status: 204 }),
  };
}

export async function startFakeApi(): Promise<FakeApi> {
  const routes = defaultRoutes();
  const requests: FakeApiRequest[] = [];

  const server: Server = createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => chunks.push(chunk));
    req.on('end', () => {
      const request: FakeApiRequest = {
        method: req.method ?? 'GET',
        url: req.url ?? '/',
        headers: req.headers,
        body: Buffer.concat(chunks),
      };
      requests.push(request);
      const answer = answerFor(request);
      res.statusCode = answer.status;
      if (answer.body === undefined) return res.end();
      const isJson = answer.contentType === undefined;
      res.setHeader('content-type', answer.contentType ?? 'application/json');
      return res.end(isJson ? JSON.stringify(answer.body) : (answer.body as string | Buffer));
    });
  });

  function answerFor(request: FakeApiRequest): FakeApiResponse {
    if (request.headers['x-internal-token'] !== TEST_INTERNAL_TOKEN) {
      return { status: 401, body: apiError('UNAUTHORIZED_CALLER') };
    }
    const path = request.url.split('?')[0] ?? '';
    const handler = routes[`${request.method} ${path}`];
    return handler ? handler(request) : { status: 404, body: apiError('NOT_FOUND') };
  }

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;

  return {
    url: `http://127.0.0.1:${port}`,
    requests,
    on(route, handler) {
      routes[route] = typeof handler === 'function' ? handler : () => handler;
    },
    close: () =>
      new Promise((resolve) => {
        server.closeAllConnections();
        server.close(() => resolve());
      }),
  };
}
