import type { Metadata } from 'next';
import { t } from '@/i18n';
import { StaffDetailPage } from '@/features/staff/staff-detail-page';

export const metadata: Metadata = { title: t.staff.detailTitle };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <StaffDetailPage staffId={id} />;
}
