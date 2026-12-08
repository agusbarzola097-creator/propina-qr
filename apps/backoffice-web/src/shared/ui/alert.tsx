import type { ReactNode } from 'react';
import { AlertIcon, InfoIcon } from './icons';

type AlertTone = 'danger' | 'neutral';

const TONES: Record<AlertTone, string> = {
  danger: 'bg-danger-tint text-danger-ink',
  neutral: 'bg-sunken text-ink',
};

interface AlertProps {
  readonly tone: AlertTone;
  /** A danger alert interrupts the reader; a counter that changes every second must not. */
  readonly politeness?: 'assertive' | 'polite';
  readonly action?: ReactNode;
  readonly children: ReactNode;
}

export function Alert({ tone, politeness = 'assertive', action, children }: AlertProps) {
  const Icon = tone === 'danger' ? AlertIcon : InfoIcon;
  return (
    <div
      role={tone === 'danger' && politeness === 'assertive' ? 'alert' : 'status'}
      className={`${TONES[tone]} flex items-start gap-3 rounded-control p-4 text-sm`}
    >
      <Icon className="mt-0.5 size-5 shrink-0" />
      <p className="flex-1">{children}</p>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
