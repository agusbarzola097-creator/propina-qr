import type { AdminTip } from '@propina/bff-contract';
import { t } from '@/i18n';
import { formatDateTime } from '@/shared/format/dates';
import { formatArs } from '@/shared/format/money';
import { ListGroup, ListRow } from '@/shared/ui/list-row';
import { Table, TableHead, TableRow, Td, Th } from '@/shared/ui/table';
import { TipStatusBadge } from './tip-status-badge';

function TipCards({ tips }: { tips: readonly AdminTip[] }) {
  return (
    <ListGroup>
      {tips.map((tip) => (
        <ListRow key={tip.id} trailing={<TipStatusBadge status={tip.status} />}>
          <p className="font-semibold tabular-nums">{formatArs(tip.amountCents)}</p>
          <p className="truncate">
            {tip.staff.displayName} · {tip.restaurant.name}
          </p>
          <p className="text-sm text-ink-subtle">{formatDateTime(tip.createdAt)}</p>
          {tip.message ? (
            <p className="mt-1 line-clamp-2 text-sm">
              “{tip.message}”{tip.payerName ? ` — ${tip.payerName}` : ''}
            </p>
          ) : null}
        </ListRow>
      ))}
    </ListGroup>
  );
}

function TipTable({ tips }: { tips: readonly AdminTip[] }) {
  return (
    <Table>
      <TableHead>
        <Th>{t.tips.columns.date}</Th>
        <Th>{t.tips.columns.person}</Th>
        <Th>{t.tips.columns.restaurant}</Th>
        <Th align="right">{t.tips.columns.amount}</Th>
        <Th>{t.tips.columns.status}</Th>
        <Th>{t.tips.columns.message}</Th>
      </TableHead>
      <tbody>
        {tips.map((tip) => (
          <TableRow key={tip.id}>
            <Td>{formatDateTime(tip.createdAt)}</Td>
            <Td>{tip.staff.displayName}</Td>
            <Td>{tip.restaurant.name}</Td>
            <Td align="right">
              <span className="font-semibold tabular-nums">{formatArs(tip.amountCents)}</span>
            </Td>
            <Td>
              <TipStatusBadge status={tip.status} />
            </Td>
            <Td>
              <div className="max-w-xs">
                {tip.message ? (
                  <p className="truncate" title={tip.message}>
                    {tip.message}
                  </p>
                ) : null}
                {tip.payerName ? (
                  <p className="truncate text-ink-subtle">{t.tips.fromPayer(tip.payerName)}</p>
                ) : null}
              </div>
            </Td>
          </TableRow>
        ))}
      </tbody>
    </Table>
  );
}

/** Cards below `lg` (the table needs 1024), the table from `lg`. */
export function TipsList({ tips }: { tips: readonly AdminTip[] }) {
  return (
    <>
      <div className="lg:hidden">
        <TipCards tips={tips} />
      </div>
      <div className="hidden lg:block">
        <TipTable tips={tips} />
      </div>
    </>
  );
}
