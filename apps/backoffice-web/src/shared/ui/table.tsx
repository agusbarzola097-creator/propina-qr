import type { ReactNode } from 'react';

type Align = 'left' | 'right';

const ALIGN: Record<Align, string> = { left: 'text-left', right: 'text-right' };

export function Table({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-card border border-line bg-surface">
      <table className="w-full text-sm text-ink">{children}</table>
    </div>
  );
}

export function TableHead({ children }: { children: ReactNode }) {
  return (
    <thead className="bg-sunken text-xs font-semibold tracking-wide text-ink-muted uppercase">
      <tr>{children}</tr>
    </thead>
  );
}

export function Th({ align = 'left', children }: { align?: Align; children?: ReactNode }) {
  return (
    <th scope="col" className={`${ALIGN[align]} px-4 py-3 font-semibold`}>
      {children}
    </th>
  );
}

interface TableRowProps {
  /** The row holds a link stretched over it, so the whole row is clickable. */
  readonly linked?: boolean;
  readonly dimmed?: boolean;
  readonly children: ReactNode;
}

export function TableRow({ linked = false, dimmed = false, children }: TableRowProps) {
  return (
    <tr
      className={`border-t border-line hover:bg-sunken/60 ${linked ? 'relative' : ''} ${dimmed ? 'text-ink-subtle' : ''}`}
    >
      {children}
    </tr>
  );
}

export function Td({ align = 'left', children }: { align?: Align; children?: ReactNode }) {
  return <td className={`${ALIGN[align]} px-4 py-3 align-middle`}>{children}</td>;
}
