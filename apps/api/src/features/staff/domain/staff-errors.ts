import { NotFoundError, UnprocessableError } from '../../../core/errors/app-error.js';

export class StaffNotFoundError extends NotFoundError {
  constructor() {
    super('STAFF_NOT_FOUND', 'Staff member not found');
  }
}

export class StaffRestaurantNotFoundError extends UnprocessableError {
  constructor(restaurantId: string) {
    super('RESTAURANT_NOT_FOUND', `Restaurant ${restaurantId} does not exist`);
  }
}
