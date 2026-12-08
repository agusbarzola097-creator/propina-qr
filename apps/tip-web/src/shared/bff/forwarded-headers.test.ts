import { describe, expect, it } from 'vitest';
import { pickForwardedHeaders } from './forwarded-headers';

describe('pickForwardedHeaders', () => {
  it('keeps the client IP chain and the request id untouched', () => {
    const incoming = new Headers({
      'x-forwarded-for': '203.0.113.7, 10.0.0.1',
      'x-request-id': 'req-1',
      cookie: 'secret',
    });
    expect(pickForwardedHeaders(incoming)).toEqual({
      'x-forwarded-for': '203.0.113.7, 10.0.0.1',
      'x-request-id': 'req-1',
    });
  });

  it('leaves out what the request did not carry', () => {
    expect(pickForwardedHeaders(new Headers({ 'x-request-id': 'req-1' }))).toEqual({
      'x-request-id': 'req-1',
    });
    expect(pickForwardedHeaders(new Headers())).toEqual({});
  });
});
