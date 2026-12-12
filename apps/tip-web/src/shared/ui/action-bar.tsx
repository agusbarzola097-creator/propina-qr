import type { ReactNode } from 'react';

/** Sticks to the bottom of the window; from `md` it stays inside the card and fills its footer. */
export function ActionBar({ children }: { children: ReactNode }) {
  return (
    <div className="sticky bottom-0 mt-auto -mx-5 flex flex-col gap-3 bg-surface px-5 pt-3 pb-[max(calc(var(--spacing)*3),env(safe-area-inset-bottom))] shadow-bar md:-mx-6 md:-mb-6 md:rounded-b-card md:px-6 md:pb-5">
      {children}
    </div>
  );
}
