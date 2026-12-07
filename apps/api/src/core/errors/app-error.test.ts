import { describe, expect, it } from 'vitest';
import { NotFoundError, UnprocessableError, ValidationError } from './app-error.js';

describe('AppError subclasses', () => {
  it('carry their status and code', () => {
    const notFound = new NotFoundError('STAFF_NOT_FOUND', 'missing');
    expect(notFound.statusCode).toBe(404);
    expect(notFound.code).toBe('STAFF_NOT_FOUND');
    expect(notFound.name).toBe('NotFoundError');
    expect(new UnprocessableError('INVALID_DATE_RANGE', 'x').statusCode).toBe(422);
  });

  it('uses VALIDATION_ERROR with details for a 400', () => {
    const error = new ValidationError('bad', [{ path: 'name', message: 'required' }]);
    expect(error.statusCode).toBe(400);
    expect(error.code).toBe('VALIDATION_ERROR');
    expect(error.details).toEqual([{ path: 'name', message: 'required' }]);
  });
});
