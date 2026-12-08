'use client';

import { useState } from 'react';
import { t } from '@/i18n';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { useStaffActivation } from '../hooks/use-staff-activation';

interface StaffStatusControlProps {
  readonly staffId: string;
  readonly displayName: string;
  readonly active: boolean;
  readonly fullWidth?: boolean;
}

/** "Desactivar" (with its confirmation dialog) for an active person, "Reactivar" otherwise. */
export function StaffStatusControl({
  staffId,
  displayName,
  active,
  fullWidth = false,
}: StaffStatusControlProps) {
  const [confirming, setConfirming] = useState(false);
  const { pending, error, setActive, clearError } = useStaffActivation(staffId);

  function close() {
    setConfirming(false);
    clearError();
  }

  if (!active) {
    return (
      <div className="flex flex-col gap-3">
        {error ? <Alert tone="danger">{error}</Alert> : null}
        <Button
          fullWidth={fullWidth}
          pending={pending}
          pendingLabel={t.staff.activation.reactivating}
          onClick={() => void setActive(true)}
        >
          {t.staff.activation.reactivate}
        </Button>
      </div>
    );
  }

  return (
    <>
      <Button variant="secondary" fullWidth={fullWidth} onClick={() => setConfirming(true)}>
        {t.staff.activation.deactivate}
      </Button>
      <Dialog
        open={confirming}
        onClose={close}
        title={t.staff.activation.confirmTitle(displayName)}
      >
        <p className="mb-6 text-base text-ink-muted">{t.staff.activation.confirmBody}</p>
        {error ? (
          <div className="mb-4">
            <Alert tone="danger">{error}</Alert>
          </div>
        ) : null}
        <div className="flex flex-col gap-3">
          <Button
            variant="danger"
            fullWidth
            pending={pending}
            pendingLabel={t.staff.activation.deactivating}
            onClick={async () => {
              if (await setActive(false)) close();
            }}
          >
            {t.staff.activation.deactivate}
          </Button>
          <Button variant="secondary" fullWidth onClick={close}>
            {t.common.cancel}
          </Button>
        </div>
      </Dialog>
    </>
  );
}
