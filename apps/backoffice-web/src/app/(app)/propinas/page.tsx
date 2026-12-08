import type { Metadata } from 'next';
import { TipsPage } from '@/features/tips/tips-page';
import type { RawSearchParams } from '@/shared/url/search-params';

export const metadata: Metadata = { title: 'Propinas' };

export default function Page({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  return <TipsPage searchParams={searchParams} />;
}
