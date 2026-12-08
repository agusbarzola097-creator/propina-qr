import { createServer, type IncomingMessage, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { forward } from './forward.js';

interface Seen {
  method?: string;
  url?: string;
  headers: IncomingMessage['headers'];
  body: string;
}

let server: Server;
let baseUrl: string;
let seen: Seen;
let reply: (res: import('node:http').ServerResponse) => void;

beforeAll(async () => {
  server = createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => chunks.push(chunk));
    req.on('end', () => {
      seen = {
        method: req.method,
        url: req.url,
        headers: req.headers,
        body: Buffer.concat(chunks).toString(),
      };
      reply(res);
    });
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(() => {
  server.closeAllConnections();
  return new Promise<void>((resolve) => server.close(() => resolve()));
});
beforeEach(() => {
  reply = (res) => res.writeHead(200, { 'content-type': 'application/json' }).end('{"ok":true}');
});

const browser = (path: string, init?: RequestInit) =>
  new Request(`https://tip.example.test/api/${path}`, init);

describe('forward', () => {
  it('relays method, path, query, body and only the allowed request headers', async () => {
    const request = browser('tip/tips?x=1', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        cookie: 'pq_session=abc',
        'idempotency-key': 'key-1',
        'x-forwarded-for': '203.0.113.7',
        'x-request-id': 'req-1',
        authorization: 'Bearer leak',
      },
      body: '{"amountCents":200000}',
    });

    const response = await forward(request, { baseUrl, segments: ['tip', 'tips'] });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(seen).toMatchObject({
      method: 'POST',
      url: '/tip/tips?x=1',
      body: '{"amountCents":200000}',
    });
    expect(seen.headers).toMatchObject({
      'content-type': 'application/json',
      cookie: 'pq_session=abc',
      'idempotency-key': 'key-1',
      'x-forwarded-for': '203.0.113.7',
      'x-request-id': 'req-1',
    });
    expect(seen.headers.authorization).toBeUndefined();
  });

  it('returns status, allowed headers and every Set-Cookie of the bff', async () => {
    reply = (res) =>
      res
        .writeHead(429, {
          'content-type': 'application/json',
          'retry-after': '30',
          'cache-control': 'no-store',
          'content-disposition': 'attachment; filename="qr.png"',
          'set-cookie': ['pq_session=new; HttpOnly', 'other=1'],
          'x-powered-by': 'leak',
        })
        .end('{}');

    const response = await forward(browser('admin/login'), {
      baseUrl,
      segments: ['admin', 'login'],
    });

    expect(response.status).toBe(429);
    expect(response.headers.get('retry-after')).toBe('30');
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(response.headers.get('content-disposition')).toBe('attachment; filename="qr.png"');
    expect(response.headers.getSetCookie()).toEqual(['pq_session=new; HttpOnly', 'other=1']);
    expect(response.headers.get('x-powered-by')).toBeNull();
  });

  it('keeps a base path and encodes each segment, so a decoded slash stays inside it', async () => {
    await forward(browser('tip/staff/a%2Fb'), {
      baseUrl: `${baseUrl}/v0/`,
      segments: ['tip', 'staff', 'a/b'],
    });
    expect(seen.url).toBe('/v0/tip/staff/a%2Fb');
  });

  it('refuses dot segments without calling the bff', async () => {
    seen = { headers: {}, body: '' };
    const response = await forward(browser('x'), { baseUrl, segments: ['tip', '..', 'admin'] });
    expect(response.status).toBe(404);
    expect(seen.url).toBeUndefined();
  });

  it('answers 502 UPSTREAM_UNAVAILABLE when the bff does not answer in time', async () => {
    reply = () => undefined;
    const response = await forward(browser('tip/tips/1'), {
      baseUrl,
      segments: ['tip', 'tips', '1'],
      timeoutMs: 100,
    });
    expect(response.status).toBe(502);
    expect(await response.json()).toMatchObject({ error: { code: 'UPSTREAM_UNAVAILABLE' } });
  });
});
