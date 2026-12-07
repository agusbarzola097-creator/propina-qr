import { describe, expect, it } from 'vitest';
import { SEED_STAFF } from './reference/seed-staff.reference.js';
import { PublicCode } from './public-code.value-object.js';

describe('PublicCode', () => {
  it('generates 10 Crockford base32 characters', () => {
    for (let index = 0; index < 200; index += 1) {
      expect(PublicCode.generate().value).toMatch(/^[0-9A-HJKMNP-TV-Z]{10}$/);
    }
  });

  it('generates different codes', () => {
    const codes = new Set(Array.from({ length: 100 }, () => PublicCode.generate().value));
    expect(codes.size).toBe(100);
  });

  it('validates the format', () => {
    expect(PublicCode.isValid('7KQ2M9XH4P')).toBe(true);
    expect(PublicCode.isValid('7kq2m9xh4p')).toBe(false);
    expect(PublicCode.isValid('7KQ2M9XH4')).toBe(false);
    expect(PublicCode.isValid('7KQ2M9XH4PP')).toBe(false);
    expect(PublicCode.isValid('7KQ2M9XH4I')).toBe(false);
    expect(PublicCode.isValid('7KQ2M9XH4U')).toBe(false);
  });

  it('parse rejects an invalid value', () => {
    expect(() => PublicCode.parse('nope')).toThrow();
  });

  it('accepts every seed public code and keeps them unique', () => {
    for (const seed of SEED_STAFF) expect(PublicCode.isValid(seed.publicCode)).toBe(true);
    expect(new Set(SEED_STAFF.map((s) => s.publicCode)).size).toBe(SEED_STAFF.length);
  });
});
