import type { Metadata } from 'next';
import { t } from '@/i18n';
import { TipsPage } from '@/features/tips/tips-page';
import type { RawSearchParams } from '@/shared/url/search-params';

export const metadata: Metadata = { title: t.tips.title };

export default function Page({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  return <TipsPage searchParams={searchParams} />;
}
