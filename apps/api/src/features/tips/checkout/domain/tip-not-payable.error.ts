import { ConflictError } from '../../../../core/errors/app-error.js';

export class TipNotPayableError extends ConflictError {
  constructor() {
    super('TIP_NOT_PAYABLE', 'The tip for this Idempotency-Key can no longer be paid');
  }
}
