import type { ReactNode } from 'react';

type StateTone = 'neutral' | 'success' | 'danger';

const TONES: Record<StateTone, string> = {
  neutral: 'bg-sunken text-ink-muted',
  success: 'bg-success-tint text-success',
  danger: 'bg-danger-tint text-danger',
};

interface StateMessageProps {
  readonly icon: ReactNode;
  readonly tone?: StateTone;
  readonly title: string;
  readonly children?: ReactNode;
  readonly action?: ReactNode;
  /** A whole-screen state (no page title above it) carries the `h1` and the larger type. */
  readonly fullScreen?: boolean;
}

export function StateMessage({
  icon,
  tone = 'neutral',
  title,
  children,
  action,
  fullScreen = false,
}: StateMessageProps) {
  const Heading = fullScreen ? 'h1' : 'h2';
  return (
    <div className="flex flex-col items-center gap-3 px-5 py-10 text-center">
      <div className={`${TONES[tone]} flex size-16 items-center justify-center rounded-full`}>
        {icon}
      </div>
      <Heading className={`${fullScreen ? 'text-2xl' : 'text-xl'} font-semibold text-ink`}>
        {title}
      </Heading>
      {children ? <p className="max-w-xs text-base text-ink-muted">{children}</p> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}
