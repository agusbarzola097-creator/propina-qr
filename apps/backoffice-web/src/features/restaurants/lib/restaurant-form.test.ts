import { describe, expect, it } from 'vitest';
import { t } from '@/i18n';
import { BffError } from '@/shared/bff/error';
import { describeSaveFailure, toRestaurantBody, validateRestaurantForm } from './restaurant-form';

describe('validateRestaurantForm', () => {
  it('requires name and address, ignoring blanks', () => {
    expect(validateRestaurantForm({ name: '  ', address: '' })).toEqual({
      name: 'Ingresá el nombre.',
      address: 'Ingresá la dirección.',
    });
  });

  it('accepts a filled form', () => {
    expect(validateRestaurantForm({ name: 'Bar', address: 'Calle 1' })).toEqual({});
  });
});

describe('toRestaurantBody', () => {
  it('trims both texts', () => {
    expect(toRestaurantBody({ name: ' Bar ', address: ' Calle 1 ' })).toEqual({
      name: 'Bar',
      address: 'Calle 1',
    });
  });
});

describe('describeSaveFailure', () => {
  it('maps VALIDATION_ERROR details to fields', () => {
    const error = new BffError(400, 'VALIDATION_ERROR', {
      details: [{ path: 'address', message: 'too long' }],
    });
    expect(describeSaveFailure(error)).toEqual({
      fieldErrors: { address: 'Ingresá la dirección.' },
    });
  });

  it.each([new BffError(500, 'INTERNAL_ERROR'), new BffError(502, 'UPSTREAM_UNAVAILABLE')])(
    'shows the generic alert for %s',
    (error) => {
      expect(describeSaveFailure(error)).toEqual({
        fieldErrors: {},
        formError: t.common.saveFailed,
      });
    },
  );

  it('falls back to the alert when no detail names a known field', () => {
    const error = new BffError(400, 'VALIDATION_ERROR', { details: [{ path: 'x', message: 'y' }] });
    expect(describeSaveFailure(error).formError).toBe(t.common.saveFailed);
  });
});
