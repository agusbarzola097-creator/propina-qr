import { NotFoundError } from '../../../core/errors/app-error.js';

export class RestaurantNotFoundError extends NotFoundError {
  constructor(id: string) {
    super('RESTAURANT_NOT_FOUND', `Restaurant ${id} not found`);
  }
}
