import type { Metadata } from 'next';
import { t } from '@/i18n';
import { SummaryPage } from '@/features/summary/summary-page';
import type { RawSearchParams } from '@/shared/url/search-params';

export const metadata: Metadata = { title: t.summary.title };

export default function Page({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  return <SummaryPage searchParams={searchParams} />;
}
