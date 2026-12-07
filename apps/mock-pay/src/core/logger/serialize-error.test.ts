import { DrizzleQueryError } from 'drizzle-orm/errors';
import Fastify from 'fastify';
import { describe, expect, it } from 'vitest';
import { registerJsonErrorHandler } from '../server/json-error-handler.js';
import { buildLoggerOptions } from './logger-options.js';
import { serializeError } from './serialize-error.js';

const SECRET_PARAMS = ['key-secret-123', 'Propina para Ana Pérez'];

function queryError(): DrizzleQueryError {
  const cause = Object.assign(new Error('duplicate key value (key-secret-123)'), {
    code: '23505',
    detail: 'Key (idempotency_key)=(key-secret-123) already exists.',
  });
  return new DrizzleQueryError('insert into "payments" values ($1, $2)', SECRET_PARAMS, cause);
}

describe('serializeError', () => {
  it('drops the bound parameters and the driver cause, keeping type, query and code', () => {
    const logged = JSON.stringify(serializeError(queryError()));

    expect(logged).not.toContain('key-secret-123');
    expect(logged).not.toContain('Ana Pérez');
    expect(logged).toContain('insert into');
    expect(logged).toContain('"code":"23505"');
    expect(logged).toContain('"type":"Error"');
  });

  it('drops every parameter when one of them spans several lines', () => {
    const error = new DrizzleQueryError(
      'insert into "payments" values ($1, $2, $3)',
      ['key-secret-123', 'Propina para\nAna Pérez', 'ref-secret'],
      new Error('timeout'),
    );
    const logged = JSON.stringify(serializeError(error));

    expect(logged).toContain('insert into');
    expect(logged).not.toContain('Ana Pérez');
    expect(logged).not.toContain('ref-secret');
  });

  it('serializes the members of an aggregate error the same way', () => {
    const aggregate = new AggregateError(
      [queryError()],
      '1 webhook attempts could not be recorded',
    );
    const serialized = serializeError(aggregate);

    expect(serialized.message).toBe('1 webhook attempts could not be recorded');
    expect(JSON.stringify(serialized)).not.toContain('key-secret-123');
    expect(serialized.errors?.[0]?.code).toBe('23505');
  });

  it('keeps the message of an ordinary error and survives a non-error', () => {
    expect(serializeError(new TypeError('boom'))).toMatchObject({
      type: 'TypeError',
      message: 'boom',
    });
    expect(serializeError('text')).toMatchObject({
      type: 'string',
      message: 'non-error value thrown',
    });
  });

  it('is the serializer the logger uses for err', () => {
    expect(buildLoggerOptions({ logLevel: 'info' }).serializers.err).toBe(serializeError);
  });

  it('keeps the parameters out of what the error handler writes', async () => {
    const lines: string[] = [];
    const app = Fastify({
      logger: {
        ...buildLoggerOptions({ logLevel: 'info' }),
        stream: { write: (line: string) => void lines.push(line) },
      },
    });
    registerJsonErrorHandler(app);
    app.get('/boom', () => {
      throw queryError();
    });

    const response = await app.inject({ method: 'GET', url: '/boom' });

    expect(response.statusCode).toBe(500);
    const logged = lines.join('');
    expect(logged).toContain('"code":"23505"');
    expect(logged).not.toContain('key-secret-123');
    expect(logged).not.toContain('Ana Pérez');
  });
});
