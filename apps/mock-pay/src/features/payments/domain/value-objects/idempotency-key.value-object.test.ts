import { describe, expect, it } from 'vitest';
import { IdempotencyKeyMissingError } from '../../../../core/errors/app-error.js';
import { IdempotencyKey } from './idempotency-key.value-object.js';

describe('IdempotencyKey.parse', () => {
  it('accepts 1 to 255 printable ASCII characters', () => {
    expect(IdempotencyKey.parse('tip-123').value).toBe('tip-123');
    expect(IdempotencyKey.parse('a'.repeat(255)).value).toHaveLength(255);
  });

  it.each([undefined, '', 'a'.repeat(256), 'ñ', 'tab\there'])('rejects %j', (raw) => {
    expect(() => IdempotencyKey.parse(raw)).toThrow(IdempotencyKeyMissingError);
  });
});
