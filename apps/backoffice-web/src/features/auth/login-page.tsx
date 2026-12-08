import { Alert } from '@/shared/ui/alert';
import { BrandMark } from '@/shared/ui/brand-mark';
import { firstParam, type RawSearchParams } from '@/shared/url/search-params';
import { LoginForm } from './login-form';
import { SESSION_EXPIRED } from './lib/login-messages';
import { safeReturnPath } from './lib/routes';

const EXPIRED_REASON = 'sesion-vencida';

export async function LoginPage({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  const raw = await searchParams;
  const expired = firstParam(raw, 'motivo') === EXPIRED_REASON;
  const returnTo = safeReturnPath(firstParam(raw, 'volver'));

  return (
    <main className="flex min-h-dvh justify-center bg-surface px-5 py-10 md:items-center md:bg-canvas md:py-16">
      <div className="w-full max-w-form md:rounded-card md:bg-surface md:p-6 md:shadow-card">
        <div className="mb-8">
          <BrandMark />
        </div>
        <h1 className="text-2xl font-semibold text-ink">Ingresar</h1>
        <p className="mt-1 mb-6 text-ink-muted">Panel de administración</p>
        {expired ? (
          <div className="mb-5">
            <Alert tone="neutral">{SESSION_EXPIRED}</Alert>
          </div>
        ) : null}
        <LoginForm returnTo={returnTo} />
      </div>
    </main>
  );
}
