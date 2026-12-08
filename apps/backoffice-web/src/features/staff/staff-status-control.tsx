'use client';

import { useState } from 'react';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { useStaffActivation } from './use-staff-activation';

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
          pendingLabel="Reactivando…"
          onClick={() => void setActive(true)}
        >
          Reactivar
        </Button>
      </div>
    );
  }

  return (
    <>
      <Button variant="secondary" fullWidth={fullWidth} onClick={() => setConfirming(true)}>
        Desactivar
      </Button>
      <Dialog open={confirming} onClose={close} title={`¿Desactivar a ${displayName}?`}>
        <p className="mb-6 text-base text-ink-muted">
          Su QR deja de aceptar propinas. Las propinas anteriores se conservan y podés volver a
          activar su QR cuando quieras.
        </p>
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
            pendingLabel="Desactivando…"
            onClick={async () => {
              if (await setActive(false)) close();
            }}
          >
            Desactivar
          </Button>
          <Button variant="secondary" fullWidth onClick={close}>
            Cancelar
          </Button>
        </div>
      </Dialog>
    </>
  );
}
