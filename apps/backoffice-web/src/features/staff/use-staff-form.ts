'use client';

import type { Staff } from '@propina/bff-contract';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { staffHref } from './lib/routes';
import {
  describeStaffSaveFailure,
  isValidAvatarUrl,
  previewInitials,
  toStaffBody,
  validateStaffForm,
  type StaffFormErrors,
} from './lib/staff-form';
import { createStaff, updateStaff } from './lib/staff.client';

export function useStaffForm(staff: Staff | undefined) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState(staff?.displayName ?? '');
  const [restaurantId, setRestaurantId] = useState(staff?.restaurant.id ?? '');
  const [avatarUrl, setAvatarUrl] = useState(staff?.avatarUrl ?? '');
  const [fieldErrors, setFieldErrors] = useState<StaffFormErrors>({});
  const [formError, setFormError] = useState<string>();
  const [pending, setPending] = useState(false);
  const [failedImage, setFailedImage] = useState<string>();

  const trimmedUrl = avatarUrl.trim();
  const previewUrl = isValidAvatarUrl(trimmedUrl) ? trimmedUrl : undefined;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const values = { displayName, restaurantId, avatarUrl };
    const errors = validateStaffForm(values);
    setFieldErrors(errors);
    setFormError(undefined);
    if (Object.keys(errors).length > 0) return;

    setPending(true);
    try {
      const body = toStaffBody(values);
      const saved = staff ? await updateStaff(staff.id, body) : await createStaff(body);
      router.push(staffHref(saved.id));
      router.refresh();
    } catch (error) {
      const failure = describeStaffSaveFailure(error);
      setFieldErrors(failure.fieldErrors);
      setFormError(failure.formError);
      setPending(false);
    }
  }

  return {
    values: { displayName, restaurantId, avatarUrl },
    setDisplayName,
    setRestaurantId,
    setAvatarUrl,
    fieldErrors,
    formError,
    pending,
    submit,
    previewInitials:
      staff && displayName === staff.displayName ? staff.initials : previewInitials(displayName),
    previewUrl,
    imageFailed: previewUrl !== undefined && failedImage === previewUrl,
    reportImageFailure: () => setFailedImage(previewUrl),
  };
}
