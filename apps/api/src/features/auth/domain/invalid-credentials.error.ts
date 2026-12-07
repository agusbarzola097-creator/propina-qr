import { UnauthorizedError } from '../../../core/errors/app-error.js';

export class InvalidCredentialsError extends UnauthorizedError {
  constructor() {
    super('INVALID_CREDENTIALS', 'Invalid email or password');
  }
}
