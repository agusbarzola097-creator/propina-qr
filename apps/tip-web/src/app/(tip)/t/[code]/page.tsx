import type { Metadata } from 'next';
import { t } from '../../../../i18n';
import { TipFormPage } from '../../../../features/tip-form/tip-form-page';

// Reads the bff on every request: a deactivated QR must stop working at once.
export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: t.pageTitle.tip };

export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <TipFormPage code={code} />;
}
