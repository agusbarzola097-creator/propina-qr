import { NotFoundError } from '../../../../core/errors/app-error.js';

export class TipStaffNotFoundError extends NotFoundError {
  constructor() {
    super('STAFF_NOT_FOUND', 'Staff member not found');
  }
}
