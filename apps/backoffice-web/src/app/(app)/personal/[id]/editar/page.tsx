import type { Metadata } from 'next';
import { t } from '@/i18n';
import { StaffFormPage } from '@/features/staff/staff-form-page';

export const metadata: Metadata = { title: t.staff.editTitle };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <StaffFormPage staffId={id} />;
}
