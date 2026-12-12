interface SpinnerProps {
  readonly size?: 'button' | 'screen';
  readonly className?: string;
}

const SIZES = { button: 'size-5', screen: 'size-10' } as const;

export function Spinner({ size = 'button', className = '' }: SpinnerProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      strokeWidth={2.5}
      aria-hidden="true"
      className={`${SIZES[size]} animate-spin [animation-duration:800ms] motion-reduce:animate-pulse ${className}`}
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" opacity="0.25" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeLinecap="round" />
    </svg>
  );
}
