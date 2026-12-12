import type { Summary } from '@propina/bff-contract';
import type { ReactNode } from 'react';
import { t } from '@/i18n';
import { formatArs } from '@/shared/format/money';
import { Badge } from '@/shared/ui/badge';
import { ListGroup, ListRow } from '@/shared/ui/list-row';
import { Table, TableHead, TableRow, Td, Th } from '@/shared/ui/table';

const amount = (cents: number) => (
  <span className="font-semibold tabular-nums">{formatArs(cents)}</span>
);

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function ByRestaurant({ rows }: { rows: Summary['byRestaurant'] }) {
  return (
    <Section title={t.summary.byRestaurant}>
      <div className="lg:hidden">
        <ListGroup>
          {rows.map((row) => (
            <ListRow
              key={row.restaurant.id}
              dimmed={row.totalCents === 0}
              trailing={amount(row.totalCents)}
            >
              <p className="truncate font-semibold">{row.restaurant.name}</p>
              <p className="text-sm">{t.summary.tipCount(row.approvedCount)}</p>
            </ListRow>
          ))}
        </ListGroup>
      </div>
      <div className="hidden lg:block">
        <Table>
          <TableHead>
            <Th>{t.summary.columns.restaurant}</Th>
            <Th align="right">{t.summary.columns.tips}</Th>
            <Th align="right">{t.summary.columns.total}</Th>
          </TableHead>
          <tbody>
            {rows.map((row) => (
              <TableRow key={row.restaurant.id} dimmed={row.totalCents === 0}>
                <Td>{row.restaurant.name}</Td>
                <Td align="right">{row.approvedCount}</Td>
                <Td align="right">{amount(row.totalCents)}</Td>
              </TableRow>
            ))}
          </tbody>
        </Table>
      </div>
    </Section>
  );
}

function ByStaff({ rows }: { rows: Summary['byStaff'] }) {
  const inactive = <Badge tone="neutral">{t.common.inactive}</Badge>;
  return (
    <Section title={t.summary.byStaff}>
      <div className="lg:hidden">
        <ListGroup>
          {rows.map((row) => (
            <ListRow
              key={`${row.staff.id}-${row.restaurant.id}`}
              dimmed={row.totalCents === 0}
              trailing={amount(row.totalCents)}
            >
              <p className="flex items-center gap-2">
                <span className="truncate font-semibold">{row.staff.displayName}</span>
                {row.staff.active ? null : inactive}
              </p>
              <p className="truncate text-sm">
                {row.restaurant.name} · {t.summary.tipCount(row.approvedCount)}
              </p>
            </ListRow>
          ))}
        </ListGroup>
      </div>
      <div className="hidden lg:block">
        <Table>
          <TableHead>
            <Th>{t.summary.columns.person}</Th>
            <Th>{t.summary.columns.restaurant}</Th>
            <Th align="right">{t.summary.columns.tips}</Th>
            <Th align="right">{t.summary.columns.total}</Th>
          </TableHead>
          <tbody>
            {rows.map((row) => (
              <TableRow key={`${row.staff.id}-${row.restaurant.id}`} dimmed={row.totalCents === 0}>
                <Td>
                  <span className="flex items-center gap-2">
                    {row.staff.displayName}
                    {row.staff.active ? null : inactive}
                  </span>
                </Td>
                <Td>{row.restaurant.name}</Td>
                <Td align="right">{row.approvedCount}</Td>
                <Td align="right">{amount(row.totalCents)}</Td>
              </TableRow>
            ))}
          </tbody>
        </Table>
      </div>
    </Section>
  );
}

export function SummaryLists({ summary }: { summary: Summary }) {
  return (
    <div className="flex flex-col gap-8">
      <ByRestaurant rows={summary.byRestaurant} />
      <ByStaff rows={summary.byStaff} />
    </div>
  );
}
