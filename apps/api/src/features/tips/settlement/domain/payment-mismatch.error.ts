import { ConflictError } from '../../../../core/errors/app-error.js';

export class PaymentMismatchError extends ConflictError {
  constructor() {
    super('PAYMENT_MISMATCH', 'The tip belongs to a different payment');
  }
}
