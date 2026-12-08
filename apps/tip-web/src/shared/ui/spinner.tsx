const SIZE_CLASS = {
  button: 'size-5 border-2',
  screen: 'size-10 border-3',
} as const;

interface SpinnerProps {
  size?: keyof typeof SIZE_CLASS;
}

/** Decorative: whoever shows it names the wait in text (`aria-busy`, a live region). */
export function Spinner({ size = 'button' }: SpinnerProps) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block shrink-0 animate-spin rounded-full border-current/25 border-t-current [animation-duration:0.8s] motion-reduce:animate-pulse ${SIZE_CLASS[size]}`}
    />
  );
}
