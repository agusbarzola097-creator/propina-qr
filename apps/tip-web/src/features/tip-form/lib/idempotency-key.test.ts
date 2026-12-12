import { uuidSchema } from '@propina/bff-contract';
import { describe, expect, it } from 'vitest';
import { newIdempotencyKey } from './idempotency-key';

describe('newIdempotencyKey', () => {
  it('is a v4 UUID the bff accepts, and differs each time', () => {
    const keys = Array.from({ length: 20 }, newIdempotencyKey);
    for (const key of keys) {
      expect(uuidSchema.safeParse(key).success).toBe(true);
      expect(key[14]).toBe('4');
    }
    expect(new Set(keys).size).toBe(keys.length);
  });
});
