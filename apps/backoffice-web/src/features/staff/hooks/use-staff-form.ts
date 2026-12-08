'use client';

import type { Staff } from '@propina/bff-contract';
import { useState } from 'react';
import { previewInitials } from '../lib/staff-form';
import { useAvatarPreview } from './use-avatar-preview';
import { useStaffSubmit } from './use-staff-submit';

export function useStaffForm(staff: Staff | undefined) {
  const [values, setValues] = useState({
    displayName: staff?.displayName ?? '',
    restaurantId: staff?.restaurant.id ?? '',
    avatarUrl: staff?.avatarUrl ?? '',
  });
  const submission = useStaffSubmit(staff, values);
  const preview = useAvatarPreview(values.avatarUrl);
  const set = (field: keyof typeof values) => (value: string) =>
    setValues((current) => ({ ...current, [field]: value }));

  const unchangedName = staff && values.displayName === staff.displayName;
  return {
    values,
    setDisplayName: set('displayName'),
    setRestaurantId: set('restaurantId'),
    setAvatarUrl: set('avatarUrl'),
    previewInitials: unchangedName ? staff.initials : previewInitials(values.displayName),
    ...submission,
    ...preview,
  };
}
