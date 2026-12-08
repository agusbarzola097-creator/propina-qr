import { isBffError } from '@/shared/bff/error';

export const NAME_MAX = 80;
export const AVATAR_URL_MAX = 500;
export const SAVE_FAILED = 'No pudimos guardar los cambios. Probá de nuevo.';
const NAME_REQUIRED = 'Ingresá el nombre.';
const RESTAURANT_REQUIRED = 'Elegí un local.';
const AVATAR_INVALID = 'El link tiene que empezar con https://.';
const RESTAURANT_GONE = 'Ese local ya no existe. Elegí otro.';

export interface StaffFormValues {
  readonly displayName: string;
  readonly restaurantId: string;
  readonly avatarUrl: string;
}

export interface StaffFormErrors {
  readonly displayName?: string;
  readonly restaurantId?: string;
  readonly avatarUrl?: string;
}

export function isValidAvatarUrl(value: string): boolean {
  if (value.length > AVATAR_URL_MAX || !value.startsWith('https://')) return false;
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

export function validateStaffForm(values: StaffFormValues): StaffFormErrors {
  const avatarUrl = values.avatarUrl.trim();
  return {
    ...(values.displayName.trim() === '' ? { displayName: NAME_REQUIRED } : {}),
    ...(values.restaurantId === '' ? { restaurantId: RESTAURANT_REQUIRED } : {}),
    ...(avatarUrl !== '' && !isValidAvatarUrl(avatarUrl) ? { avatarUrl: AVATAR_INVALID } : {}),
  };
}

/** Empty photo means "initials": the contract takes `null` for it. */
export function toStaffBody(values: StaffFormValues) {
  const avatarUrl = values.avatarUrl.trim();
  return {
    restaurantId: values.restaurantId,
    displayName: values.displayName.trim(),
    avatarUrl: avatarUrl === '' ? null : avatarUrl,
  };
}

/** First letter of the first and last word, as a preview while typing. */
export function previewInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const first = words[0];
  const last = words.at(-1);
  if (!first || !last) return '';
  const letters = words.length === 1 ? first.charAt(0) : first.charAt(0) + last.charAt(0);
  return letters.toUpperCase();
}

export interface StaffSaveFailure {
  readonly fieldErrors: StaffFormErrors;
  readonly formError?: string;
}

export function describeStaffSaveFailure(error: unknown): StaffSaveFailure {
  if (isBffError(error) && error.code === 'RESTAURANT_NOT_FOUND') {
    return { fieldErrors: { restaurantId: RESTAURANT_GONE } };
  }
  if (isBffError(error) && error.code === 'VALIDATION_ERROR') {
    const fieldErrors: { displayName?: string; restaurantId?: string; avatarUrl?: string } = {};
    for (const { path } of error.details) {
      if (path === 'displayName') fieldErrors.displayName = NAME_REQUIRED;
      if (path === 'restaurantId') fieldErrors.restaurantId = RESTAURANT_REQUIRED;
      if (path === 'avatarUrl') fieldErrors.avatarUrl = AVATAR_INVALID;
    }
    if (Object.keys(fieldErrors).length > 0) return { fieldErrors };
  }
  return { fieldErrors: {}, formError: SAVE_FAILED };
}
