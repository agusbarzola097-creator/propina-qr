import { UnprocessableError } from '../../../../core/errors/app-error.js';

export class AmountOutOfRangeError extends UnprocessableError {
  constructor(minCents: number, maxCents: number) {
    super('AMOUNT_OUT_OF_RANGE', `amountCents must be between ${minCents} and ${maxCents}`);
  }
}
