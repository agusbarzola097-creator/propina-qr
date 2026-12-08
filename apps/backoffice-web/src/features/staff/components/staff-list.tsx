import type { Staff } from '@propina/bff-contract';
import { Avatar } from '@/shared/ui/avatar';
import { Badge } from '@/shared/ui/badge';
import { ChevronRightIcon } from '@/shared/ui/icons';
import { ListGroup, ListRow } from '@/shared/ui/list-row';
import { Table, TableHead, TableRow, Td, Th } from '@/shared/ui/table';
import Link from 'next/link';
import { t } from '@/i18n';
import { staffHref } from '../lib/routes';

function StatusCell({ active }: { active: boolean }) {
  return active ? (
    <span className="text-ink-muted">{t.common.active}</span>
  ) : (
    <Badge tone="neutral">{t.common.inactive}</Badge>
  );
}

export function StaffList({ staff }: { staff: readonly Staff[] }) {
  return (
    <>
      <div className="lg:hidden">
        <ListGroup>
          {staff.map((person) => (
            <ListRow
              key={person.id}
              href={staffHref(person.id)}
              leading={<Avatar initials={person.initials} src={person.avatarUrl} size={40} />}
            >
              <p className="flex items-center gap-2">
                <span className="truncate font-semibold">{person.displayName}</span>
                {person.active ? null : <Badge tone="neutral">{t.common.inactive}</Badge>}
              </p>
              <p className="truncate text-sm text-ink-muted">{person.restaurant.name}</p>
            </ListRow>
          ))}
        </ListGroup>
      </div>
      <div className="hidden lg:block">
        <Table>
          <TableHead>
            <Th>{t.staff.columns.person}</Th>
            <Th>{t.staff.columns.restaurant}</Th>
            <Th>{t.staff.columns.status}</Th>
            <Th />
          </TableHead>
          <tbody>
            {staff.map((person) => (
              <TableRow key={person.id} linked>
                <Td>
                  <span className="flex items-center gap-3">
                    <Avatar initials={person.initials} src={person.avatarUrl} size={40} />
                    <Link
                      href={staffHref(person.id)}
                      className="font-semibold after:absolute after:inset-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink"
                    >
                      {person.displayName}
                    </Link>
                  </span>
                </Td>
                <Td>{person.restaurant.name}</Td>
                <Td>
                  <StatusCell active={person.active} />
                </Td>
                <Td align="right">
                  <ChevronRightIcon className="ml-auto size-5 text-ink-subtle" />
                </Td>
              </TableRow>
            ))}
          </tbody>
        </Table>
      </div>
    </>
  );
}
