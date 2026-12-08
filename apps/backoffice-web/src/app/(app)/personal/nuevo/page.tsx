import type { Metadata } from 'next';
import { t } from '@/i18n';
import { StaffFormPage } from '@/features/staff/staff-form-page';

export const metadata: Metadata = { title: t.staff.addTitle };

export default function Page() {
  return <StaffFormPage />;
}
