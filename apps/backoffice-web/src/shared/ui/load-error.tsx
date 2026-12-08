'use client';

import { useRouter } from 'next/navigation';
import { startTransition } from 'react';
import { t } from '@/i18n';
import { Button } from './button';
import { CloudOffIcon } from './icons';
import { StateMessage } from './state-message';

/**
 * B20: a server read failed. `reset` alone re-renders the cached error, so the retry
 * refreshes the server output first.
 */
export function LoadError({ reset }: { reset: () => void }) {
  const router = useRouter();
  return (
    <StateMessage
      fullScreen
      icon={<CloudOffIcon className="size-8" />}
      title={t.loadError.title}
      action={
        <Button
          onClick={() =>
            startTransition(() => {
              router.refresh();
              reset();
            })
          }
        >
          {t.loadError.retry}
        </Button>
      }
    >
      {t.loadError.body}
    </StateMessage>
  );
}
