'use client';

import { useRouter } from 'next/navigation';
import { t } from '../../../i18n';
import { Button } from '../../../shared/ui/button';
import { OfflineIcon } from '../../../shared/ui/icons';
import { StateMessage } from '../../../shared/ui/state-message';

export function LoadError() {
  const router = useRouter();
  return (
    <div className="flex flex-1 flex-col justify-center pb-16">
      <StateMessage
        tone="neutral"
        icon={<OfflineIcon size={28} />}
        title={t.loadError.title}
        text={t.loadError.text}
        fullScreen
        action={<Button onClick={() => router.refresh()}>{t.loadError.retry}</Button>}
      />
    </div>
  );
}
