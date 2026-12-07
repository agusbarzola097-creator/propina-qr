import { UnprocessableError } from '../../../core/errors/app-error.js';

export class StaffRestaurantNotFoundError extends UnprocessableError {
  constructor(restaurantId: string) {
    super('RESTAURANT_NOT_FOUND', `Restaurant ${restaurantId} does not exist`);
  }
}
