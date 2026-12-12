import { NotFoundError } from '../../../core/errors/app-error.js';

export class TipNotFoundError extends NotFoundError {
  constructor() {
    super('TIP_NOT_FOUND', 'Tip not found');
  }
}
