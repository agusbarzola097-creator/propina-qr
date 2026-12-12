import { t } from '@/i18n';
import { dayInBuenosAires } from '@/shared/format/dates';
import { formatArs } from '@/shared/format/money';
import { Card } from '@/shared/ui/card';
import { SummaryIcon } from '@/shared/ui/icons';
import { PageHeader } from '@/shared/ui/page-header';
import { StateMessage } from '@/shared/ui/state-message';
import type { RawSearchParams } from '@/shared/url/search-params';
import { PeriodPicker } from './components/period-picker';
import { SummaryLists } from './components/summary-lists';
import { choiceFor, describeRange, resolvePeriod } from './lib/period';
import { getSummary } from './lib/summary.server';

export async function SummaryPage({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  const today = dayInBuenosAires(new Date());
  const range = resolvePeriod(await searchParams, today);
  const summary = await getSummary(range);

  return (
    <>
      <PageHeader title={t.summary.title} />
      <PeriodPicker
        range={range}
        today={today}
        initialChoice={choiceFor(range, today)}
        description={describeRange(range)}
      />
      <div className="mb-8 grid grid-cols-2 gap-4">
        <Card>
          <p className="text-sm text-ink-muted">{t.summary.total}</p>
          <p className="mt-1 text-amount tabular-nums">{formatArs(summary.totalCents)}</p>
        </Card>
        <Card>
          <p className="text-sm text-ink-muted">{t.summary.approvedCount}</p>
          <p className="mt-1 text-3xl font-bold tabular-nums">{summary.approvedCount}</p>
        </Card>
      </div>
      {summary.totalCents === 0 ? (
        <StateMessage icon={<SummaryIcon className="size-8" />} title={t.summary.emptyTitle} />
      ) : (
        <SummaryLists summary={summary} />
      )}
    </>
  );
}
