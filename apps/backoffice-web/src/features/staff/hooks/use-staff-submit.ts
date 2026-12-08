'use client';

import type { Staff } from '@propina/bff-contract';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { staffHref } from '../lib/routes';
import {
  describeStaffSaveFailure,
  toStaffBody,
  validateStaffForm,
  type StaffFormErrors,
  type StaffFormValues,
} from '../lib/staff-form';
import { createStaff, updateStaff } from '../lib/staff.client';

/** Validates and saves the staff form: updates `staff` when given, creates otherwise. */
export function useStaffSubmit(staff: Staff | undefined, values: StaffFormValues) {
  const router = useRouter();
  const [fieldErrors, setFieldErrors] = useState<StaffFormErrors>({});
  const [formError, setFormError] = useState<string>();
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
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

  return { fieldErrors, formError, pending, submit };
}
