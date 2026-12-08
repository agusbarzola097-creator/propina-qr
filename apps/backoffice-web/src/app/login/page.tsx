import type { Metadata } from 'next';
import { t } from '@/i18n';
import { LoginPage } from '@/features/auth/login-page';
import type { RawSearchParams } from '@/shared/url/search-params';

export const metadata: Metadata = { title: t.auth.title };

export default function Page({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  return <LoginPage searchParams={searchParams} />;
}
