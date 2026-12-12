import type { ComponentProps, ReactNode } from 'react';

const PILL_CLASS =
  'h-control rounded-full border border-control bg-surface px-3 text-base font-semibold text-ink tabular-nums ' +
  'hover:border-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ' +
  'aria-pressed:border-ink aria-pressed:bg-brand-tint aria-pressed:ring-1 aria-pressed:ring-ink aria-pressed:ring-inset ' +
  'aria-disabled:pointer-events-none';

interface AmountPillProps extends Omit<ComponentProps<'button'>, 'type' | 'aria-pressed'> {
  pressed: boolean;
}

/** A shortcut that fills the amount, not a radio: with a typed amount no pill is chosen. */
export function AmountPill({ pressed, ...button }: AmountPillProps) {
  return <button {...button} type="button" aria-pressed={pressed} className={PILL_CLASS} />;
}

export function AmountPillGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div
      role="group"
      aria-label={label}
      className="mt-2 grid w-full grid-cols-[repeat(auto-fit,minmax(5rem,1fr))] gap-2"
    >
      {children}
    </div>
  );
}
