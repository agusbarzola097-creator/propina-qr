import type { ReactNode } from 'react';
import { BrandMark } from './brand-mark';

/** The tip-web page frame: full-bleed white on a phone, a centred card on `canvas` from `md`. */
export function PageShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-surface md:bg-canvas md:py-16">
      <div className="mx-auto flex min-h-dvh w-full max-w-form flex-col bg-surface px-5 md:min-h-0 md:rounded-card md:p-6 md:shadow-card">
        <div className="flex h-12 shrink-0 items-center justify-center md:mb-2">
          <BrandMark />
        </div>
        {children}
      </div>
    </div>
  );
}
