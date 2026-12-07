import { UnprocessableError } from '../../../core/errors/app-error.js';

export class InvalidDateRangeError extends UnprocessableError {
  constructor() {
    super('INVALID_DATE_RANGE', '"from" must not be after "to"');
  }
}

// Calendar days (YYYY-MM-DD) in America/Argentina/Buenos_Aires, both ends included.
// Turning them into instants is the repository's job, in SQL, so no local-time Date is involved.
export class DayRange {
  private constructor(
    readonly from: string | undefined,
    readonly to: string | undefined,
  ) {}

  // ISO dates sort lexicographically, so comparing the strings compares the days.
  static create(from?: string, to?: string): DayRange {
    if (from !== undefined && to !== undefined && from > to) throw new InvalidDateRangeError();
    return new DayRange(from, to);
  }
}
