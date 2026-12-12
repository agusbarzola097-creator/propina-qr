import type { ReactNode } from 'react';

type BadgeTone = 'success' | 'danger' | 'neutral';

const TONES: Record<BadgeTone, string> = {
  success: 'bg-success-tint text-success-ink',
  danger: 'bg-danger-tint text-danger-ink',
  neutral: 'bg-sunken text-ink-muted',
};

export function Badge({ tone, children }: { tone: BadgeTone; children: ReactNode }) {
  return (
    <span
      className={`${TONES[tone]} inline-block whitespace-nowrap rounded-badge px-2 py-0.5 text-xs font-semibold`}
    >
      {children}
    </span>
  );
}
