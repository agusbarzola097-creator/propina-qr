import { isBffError } from '@/shared/bff/error';

export const NAME_MAX = 120;
export const ADDRESS_MAX = 200;
export const SAVE_FAILED = 'No pudimos guardar los cambios. Probá de nuevo.';

export interface RestaurantFormValues {
  readonly name: string;
  readonly address: string;
}

export interface RestaurantFormErrors {
  readonly name?: string;
  readonly address?: string;
}

export function validateRestaurantForm(values: RestaurantFormValues): RestaurantFormErrors {
  return {
    ...(values.name.trim() === '' ? { name: 'Ingresá el nombre.' } : {}),
    ...(values.address.trim() === '' ? { address: 'Ingresá la dirección.' } : {}),
  };
}

export function toRestaurantBody(values: RestaurantFormValues) {
  return { name: values.name.trim(), address: values.address.trim() };
}

export interface SaveFailure {
  readonly fieldErrors: RestaurantFormErrors;
  readonly formError?: string;
}

/** VALIDATION_ERROR goes to each field by `details[].path`; anything else is the generic alert. */
export function describeSaveFailure(error: unknown): SaveFailure {
  if (!isBffError(error) || error.code !== 'VALIDATION_ERROR') {
    return { fieldErrors: {}, formError: SAVE_FAILED };
  }
  const fieldErrors: { name?: string; address?: string } = {};
  for (const detail of error.details) {
    if (detail.path === 'name') fieldErrors.name = 'Ingresá el nombre.';
    if (detail.path === 'address') fieldErrors.address = 'Ingresá la dirección.';
  }
  return Object.keys(fieldErrors).length > 0
    ? { fieldErrors }
    : { fieldErrors: {}, formError: SAVE_FAILED };
}
