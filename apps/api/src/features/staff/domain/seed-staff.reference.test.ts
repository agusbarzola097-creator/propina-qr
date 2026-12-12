import { describe, expect, it } from 'vitest';
import { PublicCode } from './public-code.value-object.js';
import { SEED_STAFF } from './seed-staff.reference.js';

describe('SEED_STAFF', () => {
  it('has valid public codes, unique among them', () => {
    for (const seed of SEED_STAFF) expect(PublicCode.isValid(seed.publicCode)).toBe(true);
    expect(new Set(SEED_STAFF.map((s) => s.publicCode)).size).toBe(SEED_STAFF.length);
  });
});
