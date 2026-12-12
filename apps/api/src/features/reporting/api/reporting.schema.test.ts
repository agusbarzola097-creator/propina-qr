import { describe, expect, it } from 'vitest';
import { tipsQuerySchema } from './reporting.schema.js';

// The api does not depend on @propina/bff-contract; this pins the value of its MIN_DATE_ONLY.
describe('tipsQuerySchema date minimum', () => {
  it('accepts 1900-01-01 and rejects 1899-12-31, as the bff contract does', () => {
    expect(tipsQuerySchema.safeParse({ from: '1900-01-01' }).success).toBe(true);
    expect(tipsQuerySchema.safeParse({ from: '1899-12-31' }).success).toBe(false);
  });
});
