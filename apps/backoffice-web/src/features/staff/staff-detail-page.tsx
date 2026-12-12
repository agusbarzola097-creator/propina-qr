import type { Staff } from '@propina/bff-contract';
import { t } from '@/i18n';
import { orNotFound } from '@/shared/bff/error';
import { Alert } from '@/shared/ui/alert';
import { Avatar } from '@/shared/ui/avatar';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { StaffIcon } from '@/shared/ui/icons';
import { StateMessage } from '@/shared/ui/state-message';
import { editStaffHref, staffListHref } from './lib/routes';
import { getStaff } from './lib/staff.server';
import { QrCard } from './components/qr-card';
import { StaffStatusControl } from './components/staff-status-control';

function DataRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2">
      <dt className="text-sm text-ink-muted">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
}

function StaffData({ staff }: { staff: Staff }) {
  return (
    <Card
      title={t.staff.detail.data}
      titleAction={
        <Button variant="ghost" size="sm" href={editStaffHref(staff.id)}>
          {t.common.edit}
        </Button>
      }
    >
      <dl className="divide-y divide-line">
        <DataRow label={t.staff.detail.name} value={staff.displayName} />
        <DataRow label={t.staff.detail.restaurant} value={staff.restaurant.name} />
        <DataRow
          label={t.staff.detail.photo}
          value={staff.avatarUrl ? t.staff.detail.withPhoto : t.staff.detail.initials}
        />
      </dl>
    </Card>
  );
}

function StaffStatusCard({ staff }: { staff: Staff }) {
  return (
    <Card title={t.staff.detail.status}>
      <p className="mb-4 text-ink-muted">
        {staff.active ? t.staff.detail.activeText : t.staff.detail.inactiveText}
      </p>
      <StaffStatusControl
        staffId={staff.id}
        displayName={staff.displayName}
        active={staff.active}
      />
    </Card>
  );
}

export async function StaffDetailPage({ staffId }: { staffId: string }) {
  const staff = await orNotFound(getStaff(staffId));
  if (!staff) {
    return (
      <StateMessage
        icon={<StaffIcon className="size-8" />}
        title={t.staff.notFound}
        action={<Button href={staffListHref}>{t.common.backToList}</Button>}
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {staff.active ? null : <Alert tone="neutral">{t.staff.detail.inactiveNotice}</Alert>}
      <header className="flex items-center gap-4">
        <Avatar initials={staff.initials} src={staff.avatarUrl} size={72} />
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold break-words">{staff.displayName}</h1>
          <p className="flex flex-wrap items-center gap-2 text-ink-muted">
            {staff.restaurant.name}
            {staff.active ? null : <Badge tone="neutral">{t.common.inactive}</Badge>}
          </p>
        </div>
      </header>
      <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[var(--container-sm)_1fr] lg:items-start">
        <QrCard staff={staff} />
        <div className="flex flex-col gap-6">
          <StaffData staff={staff} />
          <div className="hidden lg:block">
            <StaffStatusCard staff={staff} />
          </div>
          <div className="lg:hidden">
            <StaffStatusControl
              staffId={staff.id}
              displayName={staff.displayName}
              active={staff.active}
              fullWidth
            />
          </div>
        </div>
      </div>
    </div>
  );
}
