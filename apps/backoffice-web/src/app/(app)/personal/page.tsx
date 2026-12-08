import type { Metadata } from 'next';
import { StaffListPage } from '@/features/staff/staff-list-page';
import type { RawSearchParams } from '@/shared/url/search-params';

export const metadata: Metadata = { title: 'Personal' };

export default function Page({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  return <StaffListPage searchParams={searchParams} />;
}
