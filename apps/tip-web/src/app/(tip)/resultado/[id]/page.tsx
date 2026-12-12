import type { Metadata } from 'next';
import { t } from '../../../../i18n';
import { TipResultPage } from '../../../../features/tip-result/tip-result-page';

export const metadata: Metadata = { title: t.pageTitle.result };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <TipResultPage tipId={id} />;
}
