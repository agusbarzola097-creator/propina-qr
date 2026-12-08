'use client';

import { useEffect, useState } from 'react';
import { t } from '@/i18n';
import { Button } from '@/shared/ui/button';

const FEEDBACK_MS = 2000;

export function CopyLinkButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), FEEDBACK_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      // Clipboard blocked (insecure origin or permission): the link stays visible to copy by hand.
    }
  }

  return (
    <Button variant="ghost" size="sm" onClick={() => void copy()}>
      <span aria-live="polite">{copied ? t.staff.qr.copied : t.staff.qr.copyLink}</span>
    </Button>
  );
}
