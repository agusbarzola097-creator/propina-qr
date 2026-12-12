import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { isValidWebhookSignature } from './webhook-signature.js';

const secret = 'webhook-secret';
const body = Buffer.from('{"id":"evt_x"}');
const sign = (bytes: Buffer, key = secret) => createHmac('sha256', key).update(bytes).digest('hex');

describe('isValidWebhookSignature', () => {
  it('accepts the HMAC of the exact bytes', () => {
    expect(isValidWebhookSignature(secret, body, sign(body))).toBe(true);
  });

  it('rejects a missing, short, long, wrong-key or wrong-body signature', () => {
    expect(isValidWebhookSignature(secret, body, undefined)).toBe(false);
    expect(isValidWebhookSignature(secret, body, '')).toBe(false);
    expect(isValidWebhookSignature(secret, body, sign(body).slice(1))).toBe(false);
    expect(isValidWebhookSignature(secret, body, `${sign(body)}00`)).toBe(false);
    expect(isValidWebhookSignature(secret, body, sign(body, 'other'))).toBe(false);
    expect(isValidWebhookSignature(secret, body, sign(Buffer.from('{ "id":"evt_x"}')))).toBe(false);
  });
});
