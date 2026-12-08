import Link from 'next/link';
import type { ComponentProps, MouseEvent, ReactNode } from 'react';
import { Spinner } from './spinner';

const VARIANT_CLASS = {
  primary: 'bg-ink text-white hover:bg-ink-hover active:bg-ink',
  secondary: 'bg-surface text-ink border border-control hover:bg-sunken',
  ghost: 'text-ink underline-offset-4 hover:underline hover:bg-sunken',
  danger: 'bg-danger text-white hover:bg-danger-hover',
} as const;

const SIZE_CLASS = {
  md: 'h-control px-5 text-base',
  lg: 'h-control-lg px-6 text-lg',
  sm: 'h-10 px-4 text-sm',
} as const;

const BASE_CLASS =
  'inline-flex items-center justify-center gap-2 rounded-control font-semibold whitespace-nowrap ' +
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ' +
  'aria-disabled:cursor-not-allowed aria-disabled:border-transparent aria-disabled:bg-disabled aria-disabled:text-disabled-ink aria-disabled:hover:bg-disabled';

interface ButtonOptions {
  variant?: keyof typeof VARIANT_CLASS;
  size?: keyof typeof SIZE_CLASS;
  fullWidth?: boolean;
  /** Keeps the variant's colour, shows a spinner with `pendingLabel` and ignores clicks. */
  pending?: boolean;
  pendingLabel?: string;
  children: ReactNode;
}

type ButtonProps = ButtonOptions &
  Omit<ComponentProps<'button'>, keyof ButtonOptions> & { href?: undefined };
type LinkButtonProps = ButtonOptions &
  Omit<ComponentProps<typeof Link>, keyof ButtonOptions> & { href: string };

export function Button(props: ButtonProps | LinkButtonProps) {
  const {
    variant = 'primary',
    size = 'md',
    fullWidth = false,
    pending = false,
    pendingLabel,
    children,
    ...rest
  } = props;
  const className = `${BASE_CLASS} ${VARIANT_CLASS[variant]} ${SIZE_CLASS[size]} ${fullWidth ? 'w-full' : ''}`;
  const content = pending ? (
    <>
      <Spinner />
      {pendingLabel}
    </>
  ) : (
    children
  );

  if (rest.href !== undefined) {
    const { href, ...linkRest } = rest as Omit<LinkButtonProps, keyof ButtonOptions>;
    return (
      <Link {...linkRest} href={href} className={className}>
        {content}
      </Link>
    );
  }

  const {
    onClick,
    type = 'button',
    ...buttonRest
  } = rest as Omit<ButtonProps, keyof ButtonOptions>;
  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (pending) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  };
  return (
    <button
      {...buttonRest}
      type={type}
      className={className}
      aria-busy={pending || undefined}
      onClick={handleClick}
    >
      {content}
    </button>
  );
}
