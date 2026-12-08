import type { ReactNode, Ref } from 'react';

const TONE_CLASS = {
  neutral: 'bg-sunken text-ink-muted',
  success: 'bg-success-tint text-success',
  danger: 'bg-danger-tint text-danger',
} as const;

interface StateMessageProps {
  icon: ReactNode;
  tone: keyof typeof TONE_CLASS;
  title: string;
  text?: string;
  /** Anything between the text and the action: an amount, a recipient. */
  children?: ReactNode;
  action?: ReactNode;
  /** Full-screen states use a larger title. */
  fullScreen?: boolean;
  /** Lets the page move focus to the title when the state changes. */
  titleRef?: Ref<HTMLHeadingElement>;
}

export function StateMessage({
  icon,
  tone,
  title,
  text,
  children,
  action,
  fullScreen = false,
  titleRef,
}: StateMessageProps) {
  return (
    <div className="flex flex-col items-center gap-2 py-2 text-center">
      <div className={`grid size-16 place-items-center rounded-full ${TONE_CLASS[tone]}`}>
        {icon}
      </div>
      <h1
        ref={titleRef}
        tabIndex={-1}
        className={`mt-3 font-semibold outline-none ${fullScreen ? 'text-2xl' : 'text-xl'}`}
      >
        {title}
      </h1>
      {text ? <p className="max-w-xs text-base text-ink-muted">{text}</p> : null}
      {children}
      {action ? <div className="mt-4 flex w-full flex-col items-center gap-2">{action}</div> : null}
    </div>
  );
}
