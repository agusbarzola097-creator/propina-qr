'use client';

import { useRouter } from 'next/navigation';
import { startTransition } from 'react';
import { Button } from '@/shared/ui/button';
import { CloudOffIcon } from '@/shared/ui/icons';
import { StateMessage } from '@/shared/ui/state-message';

// B20: a server read failed. `reset` alone re-renders the cached error, so the retry
// refreshes the server output first.
export default function AppError({ reset }: { error: Error; reset: () => void }) {
  const router = useRouter();
  return (
    <StateMessage
      icon={<CloudOffIcon className="size-8" />}
      title="No pudimos cargar los datos."
      action={
        <Button
          onClick={() =>
            startTransition(() => {
              router.refresh();
              reset();
            })
          }
        >
          Reintentar
        </Button>
      }
    >
      Probá de nuevo en un momento.
    </StateMessage>
  );
}
