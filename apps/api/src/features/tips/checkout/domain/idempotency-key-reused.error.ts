import { UnprocessableError } from '../../../../core/errors/app-error.js';

export class IdempotencyKeyReusedError extends UnprocessableError {
  constructor() {
    super('IDEMPOTENCY_KEY_REUSED', 'Idempotency-Key was already used with a different body');
  }
}
