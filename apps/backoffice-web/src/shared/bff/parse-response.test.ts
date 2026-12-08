import { restaurantListSchema } from '@propina/bff-contract';
import { describe, expect, it } from 'vitest';
import { BffError } from './error';
import { expectNoContent, parseResponse } from './parse-response';

const restaurant = {
  id: '0b5f2a9e-3c1d-4f7a-9a51-6f0d2b8e4c11',
  name: 'Bar Central',
  address: 'Av. Corrientes 1234, CABA',
  createdAt: '2026-12-01T12:00:00.000Z',
};

describe('parseResponse', () => {
  it('returns the body when it matches the schema', async () => {
    const response = Response.json({ items: [restaurant] });
    await expect(parseResponse(response, restaurantListSchema)).resolves.toEqual({
      items: [restaurant],
    });
  });

  it('rejects a body that breaks the contract', async () => {
    const response = Response.json({ items: [{ id: 'x' }] });
    await expect(parseResponse(response, restaurantListSchema)).rejects.toMatchObject({
      status: 502,
      code: 'INVALID_RESPONSE',
    });
  });

  it('maps the error envelope, with details and Retry-After', async () => {
    const response = Response.json(
      {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'displayName: required',
          details: [{ path: 'displayName', message: 'required' }],
        },
      },
      { status: 400, headers: { 'retry-after': '12' } },
    );
    const error = await parseResponse(response, restaurantListSchema).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(BffError);
    expect(error).toMatchObject({
      status: 400,
      code: 'VALIDATION_ERROR',
      details: [{ path: 'displayName', message: 'required' }],
      retryAfterSeconds: 12,
    });
  });

  it('falls back to INTERNAL_ERROR when the error body is not an envelope', async () => {
    const response = new Response('<html>boom</html>', { status: 500 });
    await expect(parseResponse(response, restaurantListSchema)).rejects.toMatchObject({
      status: 500,
      code: 'INTERNAL_ERROR',
    });
  });

  it('flags 401 UNAUTHENTICATED as an expired session', async () => {
    const response = Response.json(
      { error: { code: 'UNAUTHENTICATED', message: 'no session' } },
      { status: 401 },
    );
    const error = await parseResponse(response, restaurantListSchema).catch((e: unknown) => e);
    expect((error as BffError).isUnauthenticated).toBe(true);
  });
});

describe('expectNoContent', () => {
  it('accepts a 204', async () => {
    await expect(expectNoContent(new Response(null, { status: 204 }))).resolves.toBeUndefined();
  });

  it('throws on an error status', async () => {
    const response = Response.json({ error: { code: 'NOT_FOUND', message: 'x' } }, { status: 404 });
    await expect(expectNoContent(response)).rejects.toMatchObject({ isNotFound: true });
  });
});
