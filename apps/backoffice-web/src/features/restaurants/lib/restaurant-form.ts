import { t } from '@/i18n';
import { isBffError } from '@/shared/bff/error';

export const NAME_MAX = 120;
export const ADDRESS_MAX = 200;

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
    ...(values.name.trim() === '' ? { name: t.restaurants.nameRequired } : {}),
    ...(values.address.trim() === '' ? { address: t.restaurants.addressRequired } : {}),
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
    return { fieldErrors: {}, formError: t.common.saveFailed };
  }
  const fieldErrors: { name?: string; address?: string } = {};
  for (const detail of error.details) {
    if (detail.path === 'name') fieldErrors.name = t.restaurants.nameRequired;
    if (detail.path === 'address') fieldErrors.address = t.restaurants.addressRequired;
  }
  return Object.keys(fieldErrors).length > 0
    ? { fieldErrors }
    : { fieldErrors: {}, formError: t.common.saveFailed };
}
