import { t } from '@/i18n';
import { listRestaurants } from '@/features/restaurants/lib/restaurants.server';
import { listStaff } from '@/features/staff/lib/staff.server';
import { Button } from '@/shared/ui/button';
import { TipsIcon, SearchOffIcon } from '@/shared/ui/icons';
import { PageHeader } from '@/shared/ui/page-header';
import { Pagination } from '@/shared/ui/pagination';
import { StateMessage } from '@/shared/ui/state-message';
import type { RawSearchParams } from '@/shared/url/search-params';
import { TipsFiltersBar } from './components/tips-filters-bar';
import { TipsList } from './components/tips-list';
import { tipsHref } from './lib/routes';
import {
  countActiveFilters,
  hasInvalidDateRange,
  parseTipsFilters,
  tipsFiltersHref,
} from './lib/tips-filters';
import { listTips } from './lib/tips.server';

export async function TipsPage({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  const filters = parseTipsFilters(await searchParams);
  const rangeInvalid = hasInvalidDateRange(filters);
  const [restaurants, staff, result] = await Promise.all([
    listRestaurants(),
    listStaff(),
    // The bff would answer 422 INVALID_DATE_RANGE; the field already says it, so skip the call.
    rangeInvalid ? undefined : listTips(filters),
  ]);

  return (
    <>
      <PageHeader title={t.tips.title} />
      <TipsFiltersBar filters={filters} restaurants={restaurants} staff={staff} />
      {result ? <Results filters={filters} result={result} /> : null}
    </>
  );
}

function Results({
  filters,
  result,
}: {
  filters: ReturnType<typeof parseTipsFilters>;
  result: Awaited<ReturnType<typeof listTips>>;
}) {
  const { items, page, pageSize, total } = result;

  if (items.length === 0 && page === 1) {
    if (countActiveFilters(filters) === 0) {
      return (
        <StateMessage icon={<TipsIcon className="size-8" />} title={t.tips.emptyTitle}>
          {t.tips.emptyBody}
        </StateMessage>
      );
    }
    return (
      <StateMessage
        icon={<SearchOffIcon className="size-8" />}
        title={t.tips.noMatchTitle}
        action={
          <Button variant="secondary" href={tipsHref}>
            {t.tips.filters.clearAll}
          </Button>
        }
      />
    );
  }

  const lastPage = Math.max(1, Math.ceil(total / pageSize));
  if (items.length === 0) {
    return (
      <StateMessage
        icon={<SearchOffIcon className="size-8" />}
        title={t.tips.pastEndTitle}
        action={
          <Button variant="secondary" href={tipsFiltersHref({ ...filters, page: lastPage })}>
            {t.tips.goToLastPage}
          </Button>
        }
      />
    );
  }

  return (
    <>
      <TipsList tips={items} />
      <Pagination
        page={page}
        pageSize={pageSize}
        total={total}
        previousHref={page > 1 ? tipsFiltersHref({ ...filters, page: page - 1 }) : undefined}
        nextHref={page < lastPage ? tipsFiltersHref({ ...filters, page: page + 1 }) : undefined}
      />
    </>
  );
}
