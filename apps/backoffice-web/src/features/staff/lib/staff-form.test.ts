import { createStaffBodySchema } from '@propina/bff-contract';
import { describe, expect, it } from 'vitest';
import { t } from '@/i18n';
import { BffError } from '@/shared/bff/error';
import {
  describeStaffSaveFailure,
  isValidAvatarUrl,
  previewInitials,
  toStaffBody,
  validateStaffForm,
} from './staff-form';

const RESTAURANT = '0b5f2a9e-3c1d-4f7a-9a51-6f0d2b8e4c11';
const valid = { displayName: 'Ana Pérez', restaurantId: RESTAURANT, avatarUrl: '' };

describe('validateStaffForm', () => {
  it('accepts a form with no photo', () => {
    expect(validateStaffForm(valid)).toEqual({});
  });

  it('asks for name and restaurant', () => {
    expect(validateStaffForm({ ...valid, displayName: ' ', restaurantId: '' })).toEqual({
      displayName: 'Ingresá el nombre.',
      restaurantId: 'Elegí un local.',
    });
  });

  it.each(['http://x.com/a.png', 'ftp://x.com', 'https://', 'foto.png'])(
    'rejects the photo link %s',
    (avatarUrl) => {
      expect(validateStaffForm({ ...valid, avatarUrl }).avatarUrl).toBe(
        'El link tiene que empezar con https://.',
      );
    },
  );

  it('accepts an https link', () => {
    expect(isValidAvatarUrl('https://cdn.example.com/a.png')).toBe(true);
  });
});

describe('toStaffBody', () => {
  it('sends null for an empty photo and passes the contract schema', () => {
    const body = toStaffBody({ ...valid, displayName: ' Ana Pérez ' });
    expect(body).toEqual({ restaurantId: RESTAURANT, displayName: 'Ana Pérez', avatarUrl: null });
    expect(createStaffBodySchema.safeParse(body).success).toBe(true);
  });

  it('keeps a trimmed link', () => {
    const body = toStaffBody({ ...valid, avatarUrl: ' https://cdn.example.com/a.png ' });
    expect(body.avatarUrl).toBe('https://cdn.example.com/a.png');
    expect(createStaffBodySchema.safeParse(body).success).toBe(true);
  });
});

describe('previewInitials', () => {
  it.each([
    ['Ana Pérez', 'AP'],
    ['  maría de los ángeles  ', 'MÁ'],
    ['Sol', 'S'],
    ['', ''],
  ])('%j -> %j', (name, initials) => {
    expect(previewInitials(name)).toBe(initials);
  });
});

describe('describeStaffSaveFailure', () => {
  it('maps RESTAURANT_NOT_FOUND to the restaurant field', () => {
    expect(describeStaffSaveFailure(new BffError(422, 'RESTAURANT_NOT_FOUND'))).toEqual({
      fieldErrors: { restaurantId: 'Ese local ya no existe. Elegí otro.' },
    });
  });

  it('maps VALIDATION_ERROR details to their fields', () => {
    const error = new BffError(400, 'VALIDATION_ERROR', {
      details: [{ path: 'avatarUrl', message: 'x' }],
    });
    expect(describeStaffSaveFailure(error).fieldErrors.avatarUrl).toBeDefined();
  });

  it.each([
    new BffError(500, 'INTERNAL_ERROR'),
    new BffError(502, 'UPSTREAM_UNAVAILABLE'),
    new Error('x'),
  ])('shows the generic alert for %s', (error) => {
    expect(describeStaffSaveFailure(error)).toEqual({
      fieldErrors: {},
      formError: t.common.saveFailed,
    });
  });
});
