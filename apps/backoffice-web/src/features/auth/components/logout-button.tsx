'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/shared/ui/button';
import { t } from '@/i18n';
import { logout } from '../lib/auth.client';
import { loginHref } from '../lib/routes';

export function LogoutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function handleClick() {
    setPending(true);
    try {
      await logout();
    } finally {
      // The cookie is cleared by a 204; if the call failed, the bff 401 sends them back anyway.
      router.push(loginHref());
      router.refresh();
    }
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      pending={pending}
      pendingLabel={t.auth.loggingOut}
      onClick={handleClick}
    >
      {t.auth.logout}
    </Button>
  );
}
