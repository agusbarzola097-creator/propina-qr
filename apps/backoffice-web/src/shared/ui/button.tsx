import Link from 'next/link';
import type { ButtonHTMLAttributes, MouseEvent, ReactNode } from 'react';
import { focusRing } from './styles';
import { Spinner } from './spinner';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'md' | 'lg' | 'sm' | 'adaptive';

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-ink text-white hover:bg-ink-hover active:bg-ink',
  secondary: 'bg-surface text-ink border border-control hover:bg-sunken',
  ghost: 'text-ink underline-offset-4 hover:underline hover:bg-sunken',
  danger: 'bg-danger text-white hover:bg-danger-hover',
};

// `adaptive` is `md` on a phone and `sm` from `lg`: the spec keeps `sm` for desktop tables.
const SIZES: Record<ButtonSize, string> = {
  md: 'h-control px-5 text-base',
  lg: 'h-control-lg px-6 text-lg',
  sm: 'h-10 px-4 text-sm',
  adaptive: 'h-control px-5 text-base lg:h-10 lg:px-4 lg:text-sm',
};

const BASE =
  'inline-flex items-center justify-center gap-2 rounded-control font-semibold select-none';
const DISABLED =
  'bg-disabled text-disabled-ink border-transparent cursor-not-allowed hover:bg-disabled hover:no-underline';

interface ButtonOwnProps {
  readonly variant?: ButtonVariant;
  readonly size?: ButtonSize;
  readonly fullWidth?: boolean;
  readonly pending?: boolean;
  readonly pendingLabel?: string;
  readonly href?: string;
  /** A file download: rendered as a plain anchor so the router doesn't take the click. */
  readonly download?: boolean;
  readonly disabled?: boolean;
  readonly className?: string;
  readonly children: ReactNode;
}

export type ButtonProps = ButtonOwnProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, keyof ButtonOwnProps>;

export function Button({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  pending = false,
  pendingLabel,
  href,
  download = false,
  disabled = false,
  className = '',
  children,
  onClick,
  ...rest
}: ButtonProps) {
  const inactive = disabled && !pending;
  const classes = [
    BASE,
    SIZES[size],
    inactive ? DISABLED : VARIANTS[variant],
    focusRing,
    fullWidth ? 'w-full' : '',
    className,
  ].join(' ');
  const content = pending ? (
    <>
      <Spinner />
      {pendingLabel ?? children}
    </>
  ) : (
    children
  );

  if (href && disabled) {
    return (
      <span role="link" aria-disabled="true" className={classes}>
        {content}
      </span>
    );
  }
  if (href && download) {
    return (
      <a href={href} download className={classes}>
        {content}
      </a>
    );
  }
  if (href) {
    return (
      <Link href={href} className={classes}>
        {content}
      </Link>
    );
  }

  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    if (pending) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  }

  // A Server Component (the pagination) renders this without a handler; passing one
  // anyway makes the server render fail, since a function can't cross to the client.
  const needsHandler = Boolean(onClick) || pending;

  return (
    <button
      type="button"
      {...rest}
      disabled={inactive}
      aria-busy={pending || undefined}
      onClick={needsHandler ? handleClick : undefined}
      className={classes}
    >
      {content}
    </button>
  );
}
