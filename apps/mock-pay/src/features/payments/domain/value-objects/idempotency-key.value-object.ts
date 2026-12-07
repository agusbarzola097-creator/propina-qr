import { IdempotencyKeyMissingError } from '../../../../core/errors/app-error.js';

const IDEMPOTENCY_KEY_PATTERN = /^[\x20-\x7E]{1,255}$/;

export class IdempotencyKey {
  private constructor(readonly value: string) {}

  static parse(raw: string | undefined): IdempotencyKey {
    if (raw === undefined || !IDEMPOTENCY_KEY_PATTERN.test(raw)) {
      throw new IdempotencyKeyMissingError();
    }
    return new IdempotencyKey(raw);
  }
}
