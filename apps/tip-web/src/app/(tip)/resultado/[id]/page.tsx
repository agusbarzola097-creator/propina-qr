import type { Metadata } from 'next';
import { TipResultPage } from '../../../../features/tip-result/tip-result-page';

export const metadata: Metadata = { title: 'Resultado del pago · Propina QR' };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <TipResultPage tipId={id} />;
}
