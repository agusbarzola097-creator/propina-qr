import { createServer, type IncomingMessage, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { FetchWebhookClient } from './fetch-webhook.client.js';

interface Seen {
  url: string;
  headers: IncomingMessage['headers'];
  body: string;
}

let server: Server | undefined;
afterEach(
  () => new Promise<void>((resolve) => (server ? server.close(() => resolve()) : resolve())),
);

async function listen(
  handler: (
    seen: Seen,
    respond: (status: number, headers?: Record<string, string>) => void,
  ) => void,
) {
  const seen: Seen[] = [];
  server = createServer((req, res) => {
    let body = '';
    req.on('data', (chunk) => (body += chunk));
    req.on('end', () => {
      const entry = { url: req.url ?? '', headers: req.headers, body };
      seen.push(entry);
      handler(entry, (status, headers) => {
        res.writeHead(status, headers);
        res.end();
      });
    });
  });
  await new Promise<void>((resolve) => server?.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  return { base: `http://127.0.0.1:${port}`, seen };
}

describe('FetchWebhookClient', () => {
  it('posts the exact body with the signature and user agent headers', async () => {
    const { base, seen } = await listen((_seen, respond) => respond(204));
    const result = await new FetchWebhookClient().send({
      url: `${base}/hook`,
      body: '{"id":"evt_1"}',
      signature: 'abc',
    });

    expect(result).toEqual({ statusCode: 204 });
    expect(seen[0]?.body).toBe('{"id":"evt_1"}');
    expect(seen[0]?.headers).toMatchObject({
      'content-type': 'application/json',
      'x-mockpay-signature': 'abc',
      'user-agent': 'mock-pay-webhooks/1.0',
    });
  });

  it('reports the status of a failing receiver', async () => {
    const { base } = await listen((_seen, respond) => respond(500));
    const result = await new FetchWebhookClient().send({ url: base, body: '{}', signature: 's' });
    expect(result).toEqual({ statusCode: 500 });
  });

  it('does not follow redirects', async () => {
    const { base, seen } = await listen((entry, respond) =>
      entry.url === '/hook' ? respond(302, { location: '/elsewhere' }) : respond(200),
    );
    const result = await new FetchWebhookClient().send({
      url: `${base}/hook`,
      body: '{}',
      signature: 's',
    });

    expect(result).toEqual({ statusCode: 302 });
    expect(seen.map((s) => s.url)).toEqual(['/hook']);
  });

  it('gives up on a receiver slower than the timeout', async () => {
    const { base } = await listen(() => undefined);
    const result = await new FetchWebhookClient(fetch, 50).send({
      url: base,
      body: '{}',
      signature: 's',
    });
    expect(result).toEqual({ error: 'timeout' });
  });

  it('turns a refused connection into an error, never a throw', async () => {
    const { base } = await listen((_seen, respond) => respond(200));
    await new Promise<void>((resolve) => server?.close(() => resolve()));
    const result = await new FetchWebhookClient().send({ url: base, body: '{}', signature: 's' });
    expect(result.statusCode).toBeUndefined();
    expect(result.error).toBeTruthy();
  });
});
