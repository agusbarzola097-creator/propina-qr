import { describe, expect, it } from 'vitest';
import { IdempotencyKeyReusedError, PaymentNotFoundError } from '../errors/app-error.js';
import { mapError } from './map-error.js';

describe('mapError', () => {
  it('maps typed errors to their status and code', () => {
    expect(mapError(new PaymentNotFoundError())).toMatchObject({
      status: 404,
      code: 'payment_not_found',
    });
    expect(mapError(new IdempotencyKeyReusedError())).toMatchObject({
      status: 422,
      code: 'idempotency_key_reused',
    });
  });

  it('names the offending field of a schema violation', () => {
    const error = Object.assign(new Error('x'), {
      validation: [{ instancePath: '/amount', message: 'must be integer' }],
    });
    expect(mapError(error)).toMatchObject({
      status: 400,
      code: 'invalid_request',
      param: 'amount',
    });
  });

  it('hides unexpected failures behind a 500', () => {
    expect(mapError(new Error('db password in message'))).toEqual({
      status: 500,
      code: 'internal_error',
      message: 'internal error',
    });
  });
});
