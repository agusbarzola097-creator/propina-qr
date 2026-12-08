import type { Metadata } from 'next';
import { StaffFormPage } from '@/features/staff/staff-form-page';

export const metadata: Metadata = { title: 'Editar persona' };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <StaffFormPage staffId={id} />;
}
