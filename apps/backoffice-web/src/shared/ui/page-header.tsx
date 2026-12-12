import type { ReactNode } from 'react';

interface PageHeaderProps {
  readonly title: string;
  readonly action?: ReactNode;
}

export function PageHeader({ title, action }: PageHeaderProps) {
  return (
    <div className="mb-6 flex items-center justify-between gap-3">
      <h1 className="text-2xl font-semibold text-ink lg:text-3xl">{title}</h1>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
