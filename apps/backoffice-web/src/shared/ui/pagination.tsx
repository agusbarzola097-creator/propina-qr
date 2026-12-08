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
      aria-label="Paginación"
      className="mt-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between"
    >
      <p className="text-sm text-ink-muted" aria-live="polite">
        {first}–{last} de {total}
      </p>
      <div className="flex gap-3 md:gap-2">
        <Button
          variant="secondary"
          size="adaptive"
          className="flex-1 md:flex-none"
          href={previousHref}
          disabled={!previousHref}
        >
          Anterior
        </Button>
        <Button
          variant="secondary"
          size="adaptive"
          className="flex-1 md:flex-none"
          href={nextHref}
          disabled={!nextHref}
        >
          Siguiente
        </Button>
      </div>
    </nav>
  );
}
