import { t } from '@/i18n';
import { Button } from './button';

interface PaginationProps {
  readonly page: number;
  readonly pageSize: number;
  readonly total: number;
  readonly previousHref?: string;
  readonly nextHref?: string;
}

export function Pagination({ page, pageSize, total, previousHref, nextHref }: PaginationProps) {
  const first = (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, total);
  return (
    <nav
      aria-label={t.pagination.label}
      className="mt-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between"
    >
      <p className="text-sm text-ink-muted" aria-live="polite">
        {t.pagination.range(first, last, total)}
      </p>
      <div className="flex gap-3 md:gap-2">
        <Button
          variant="secondary"
          size="adaptive"
          className="flex-1 md:flex-none"
          href={previousHref}
          disabled={!previousHref}
        >
          {t.pagination.previous}
        </Button>
        <Button
          variant="secondary"
          size="adaptive"
          className="flex-1 md:flex-none"
          href={nextHref}
          disabled={!nextHref}
        >
          {t.pagination.next}
        </Button>
      </div>
    </nav>
  );
}
