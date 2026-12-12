import type { ReactNode } from 'react';
import { AlertIcon, InfoIcon } from './icons';

const TONE = {
  danger: { className: 'bg-danger-tint text-danger-ink', role: 'alert', Icon: AlertIcon },
  neutral: { className: 'bg-sunken text-ink', role: 'status', Icon: InfoIcon },
} as const;

interface AlertProps {
  tone: keyof typeof TONE;
  children: ReactNode;
  action?: ReactNode;
}

export function Alert({ tone, children, action }: AlertProps) {
  const { className, role, Icon } = TONE[tone];
  return (
    <div role={role} className={`flex items-start gap-3 rounded-control p-4 text-sm ${className}`}>
      <Icon />
      <p className="min-w-0 flex-1">{children}</p>
      {action}
    </div>
  );
}
