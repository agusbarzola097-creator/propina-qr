import type { TipResult } from '@propina/bff-contract';
import { t } from '../../../i18n';
import { formatArs } from '../../../shared/money/format-ars';
import { formatBuenosAires } from '../lib/format-date';

/** Amount and recipient, shown in every state that has data. */
export function ResultDetails({ tip }: { tip: TipResult }) {
  const paidAt = tip.paidAt ? formatBuenosAires(new Date(tip.paidAt)) : undefined;
  return (
    <div className="mt-2 flex flex-col items-center gap-1">
      <p className="text-amount tabular-nums">{formatArs(tip.amountCents)}</p>
      <p className="text-ink-muted">
        {t.result.forWho(tip.staff.displayName, tip.restaurant.name)}
      </p>
      {paidAt ? (
        <p className="text-sm text-ink-subtle">{t.result.paidAt(paidAt.date, paidAt.time)}</p>
      ) : null}
    </div>
  );
}
