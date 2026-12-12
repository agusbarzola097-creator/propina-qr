import { t } from '@/i18n';
import { listRestaurants } from '@/features/restaurants/lib/restaurants.server';
import { orNotFound } from '@/shared/bff/error';
import { Button } from '@/shared/ui/button';
import { StaffIcon } from '@/shared/ui/icons';
import { PageHeader } from '@/shared/ui/page-header';
import { StateMessage } from '@/shared/ui/state-message';
import { staffListHref } from './lib/routes';
import { getStaff } from './lib/staff.server';
import { StaffForm } from './components/staff-form';

/** The create form, or the edit form when `staffId` is given. */
export async function StaffFormPage({ staffId }: { staffId?: string }) {
  if (!staffId) {
    const restaurants = await listRestaurants();
    return (
      <>
        <PageHeader title={t.staff.addTitle} />
        <StaffForm restaurants={restaurants} />
      </>
    );
  }

  const [staff, restaurants] = await Promise.all([
    orNotFound(getStaff(staffId)),
    listRestaurants(),
  ]);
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
    <>
      <PageHeader title={t.staff.editTitle} />
      <StaffForm key={staff.id} restaurants={restaurants} staff={staff} />
    </>
  );
}
