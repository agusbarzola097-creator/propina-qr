import type { Metadata } from 'next';
import { StaffFormPage } from '@/features/staff/staff-form-page';

export const metadata: Metadata = { title: 'Agregar persona' };

export default function Page() {
  return <StaffFormPage />;
}
