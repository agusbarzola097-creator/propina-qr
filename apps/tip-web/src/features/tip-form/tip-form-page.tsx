import { LoadError } from './components/load-error';
import { TipForm } from './components/tip-form';
import { UnavailableMessage } from './components/unavailable-message';
import { lookupStaff } from './lib/staff.server';

export async function TipFormPage({ code }: { code: string }) {
  const lookup = await lookupStaff(code);
  if (lookup.kind === 'not-found') return <UnavailableMessage />;
  if (lookup.kind === 'failed') return <LoadError />;
  return <TipForm staff={lookup.staff} />;
}
