'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { t } from '@/i18n';
import { updateStaff } from '../lib/staff.client';

export function useStaffActivation(staffId: string) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();

  async function setActive(active: boolean): Promise<boolean> {
    setPending(true);
    setError(undefined);
    try {
      await updateStaff(staffId, { active });
      router.refresh();
      return true;
    } catch {
      setError(t.common.saveFailed);
      return false;
    } finally {
      setPending(false);
    }
  }

  return { pending, error, setActive, clearError: () => setError(undefined) };
}
