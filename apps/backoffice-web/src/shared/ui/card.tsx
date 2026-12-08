import type { ReactNode } from 'react';

interface CardProps {
  readonly title?: string;
  readonly titleAction?: ReactNode;
  readonly className?: string;
  readonly children: ReactNode;
}

export function Card({ title, titleAction, className = '', children }: CardProps) {
  return (
    <section className={`rounded-card border border-line bg-surface p-5 ${className}`}>
      {title ? (
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-ink">{title}</h2>
          {titleAction}
        </div>
      ) : null}
      {children}
    </section>
  );
}
