import type { Metadata } from 'next';
import { StaffDetailPage } from '@/features/staff/staff-detail-page';

export const metadata: Metadata = { title: 'Persona' };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <StaffDetailPage staffId={id} />;
}
