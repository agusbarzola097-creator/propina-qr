import Link from 'next/link';
import type { ReactNode } from 'react';
import { ChevronRightIcon } from './icons';
import { focusRing } from './styles';

export function ListGroup({ children }: { children: ReactNode }) {
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
      {children}
    </ul>
  );
}

interface ListRowProps {
  /** Makes the whole row a link, with a chevron unless `trailing` replaces it. */
  readonly href?: string;
  readonly leading?: ReactNode;
  readonly trailing?: ReactNode;
  readonly dimmed?: boolean;
  readonly children: ReactNode;
}

const ROW = 'flex min-h-16 items-center gap-3 px-4 py-3';

export function ListRow({ href, leading, trailing, dimmed = false, children }: ListRowProps) {
  const body = (
    <>
      {leading}
      <div className="min-w-0 flex-1">{children}</div>
      {trailing}
      {href && !trailing ? <ChevronRightIcon className="size-5 shrink-0 text-ink-subtle" /> : null}
    </>
  );
  const tone = dimmed ? 'text-ink-subtle' : 'text-ink';
  return (
    <li>
      {href ? (
        <Link
          href={href}
          className={`${ROW} ${tone} hover:bg-sunken/60 ${focusRing} focus-visible:-outline-offset-2`}
        >
          {body}
        </Link>
      ) : (
        <div className={`${ROW} ${tone}`}>{body}</div>
      )}
    </li>
  );
}
