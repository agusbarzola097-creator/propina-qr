import { DrizzleQueryError } from 'drizzle-orm';
import Fastify from 'fastify';
import { describe, expect, it } from 'vitest';
import { buildApp } from '../../app.js';
import { TEST_INTERNAL_TOKEN } from '../../app.test-support.js';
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

describe('logging a failed query', () => {
  const lines: string[] = [];
  const database = createTestDatabase(); // closed inside the test, on purpose

  it('does not put the admin email in the log line when the database is gone', async () => {
    const { db, close } = await database;
    const app = buildApp({
      config: { logLevel: 'info', internalApiToken: TEST_INTERNAL_TOKEN },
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
