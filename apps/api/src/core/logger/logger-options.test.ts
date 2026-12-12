import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { DrizzleQueryError } from 'drizzle-orm';
import Fastify from 'fastify';
import { describe, expect, it } from 'vitest';
import { buildApp } from '../../app.js';
import { buildTestConfig, TEST_INTERNAL_TOKEN } from '../../app.test-support.js';
import { HttpRequestError, requestJson } from '../http/json-http.js';
import { createTestDatabase } from '../database/pglite-test-database.test-support.js';
import { buildLoggerOptions, serializeError } from './logger-options.js';

const EMAIL = 'admin@example.com';

describe('serializeError', () => {
  it('keeps the query text and the driver cause, never the params or the wrapped message', () => {
    const cause = Object.assign(new Error('connection terminated'), { code: '57P01' });
    const error = new DrizzleQueryError('select 1 where email = $1', [EMAIL, 'argon2-hash'], cause);

    const serialized = serializeError(error);

    expect(serialized).toMatchObject({
      type: 'Error',
      message: 'connection terminated',
      query: 'select 1 where email = $1',
      code: '57P01',
    });
    expect(JSON.stringify(serialized)).not.toContain(EMAIL);
    expect(JSON.stringify(serialized)).not.toContain('argon2-hash');
  });

  it('keeps type, message and stack of any other error', () => {
    expect(serializeError(new TypeError('boom'))).toMatchObject({
      type: 'TypeError',
      message: 'boom',
    });
  });
});

describe('serializeError causes', () => {
  const SECRET_URL = 'http://secret-host.internal/v1/payments?key=abc';

  it('logs a constructed TimeoutError cause', () => {
    const reason = new DOMException(`timed out calling ${SECRET_URL}`, 'TimeoutError');
    const error = new HttpRequestError('POST request failed', undefined, { cause: reason });

    expect(serializeError(error).causes).toEqual([{ name: 'TimeoutError' }]);
  });

  it('logs a real timeout from requestJson as TimeoutError', async () => {
    const server = createServer(() => undefined);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address() as AddressInfo;
    const error = await requestJson({
      url: `http://127.0.0.1:${port}/`,
      method: 'GET',
      timeoutMs: 50,
    }).catch((e: unknown) => e);
    server.closeAllConnections();
    server.close();

    expect(JSON.stringify(serializeError(error).causes)).toContain('TimeoutError');
  });

  it('logs a refused connection as ECONNREFUSED on a closed port', async () => {
    const server = createServer();
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address() as AddressInfo;
    await new Promise((resolve) => server.close(resolve));

    const error = await requestJson({
      url: `http://127.0.0.1:${port}/`,
      method: 'GET',
      timeoutMs: 2000,
    }).catch((e: unknown) => e);

    expect(JSON.stringify(serializeError(error).causes)).toContain('ECONNREFUSED');
  });

  it('never logs the message of a cause and bounds a cyclic chain', () => {
    const inner = Object.assign(new Error(SECRET_URL), { code: 'ECONNREFUSED' });
    const outer = new TypeError(`fetch failed ${SECRET_URL}`, { cause: inner });
    Object.assign(inner, { cause: outer });
    const error = new HttpRequestError('POST request failed', undefined, { cause: outer });

    const serialized = serializeError(error);

    expect(serialized.causes).toHaveLength(3);
    expect(serialized.causes).toContainEqual({ name: 'Error', code: 'ECONNREFUSED' });
    expect(JSON.stringify(serialized)).not.toContain(SECRET_URL);
  });
});

describe('logging a failed query', () => {
  const lines: string[] = [];
  const database = createTestDatabase(); // closed inside the test, on purpose

  it('does not put the admin email in the log line when the database is gone', async () => {
    const { db, close } = await database;
    const app = buildApp({
      config: buildTestConfig({ logLevel: 'info' }),
      db,
      logStream: { write: (line) => lines.push(line) },
    });
    await app.ready();
    await close();

    const response = await app.inject({
      method: 'POST',
      url: '/v1/admin/auth/verify',
      headers: { 'x-internal-token': TEST_INTERNAL_TOKEN },
      payload: { email: EMAIL, password: 'whatever-password' },
    });
    await app.close();

    expect(response.statusCode).toBe(500);
    const errorLine = lines.find((line) => line.includes('unhandled error'));
    expect(errorLine).toBeDefined();
    expect(errorLine).toContain('"query"');
    expect(lines.join('')).not.toContain(EMAIL);
  });
  it('serializes a bare error passed without a message, keeping the params out of msg', () => {
    const written: string[] = [];
    const { log: logger } = Fastify({
      logger: {
        ...buildLoggerOptions({ logLevel: 'info' }),
        stream: { write: (line: string) => void written.push(line) },
      },
    });
    const error = new DrizzleQueryError('select 1 where email = $1', [EMAIL], new Error('down'));

    logger.error(error);

    expect(written.join('')).toContain('"query"');
    expect(written.join('')).not.toContain(EMAIL);
  });
});
