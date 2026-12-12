import { listRestaurants } from '@/features/restaurants/lib/restaurants.server';
import { newRestaurantHref } from '@/features/restaurants/lib/routes';
import { t } from '@/i18n';
import { Button } from '@/shared/ui/button';
import { StaffIcon } from '@/shared/ui/icons';
import { PageHeader } from '@/shared/ui/page-header';
import { StateMessage } from '@/shared/ui/state-message';
import type { RawSearchParams } from '@/shared/url/search-params';
import { StaffList } from './components/staff-list';
import { StaffListFilters } from './components/staff-list-filters';
import { newStaffHref } from './lib/routes';
import {
  activeFlag,
  hasStaffFilters,
  parseStaffFilters,
  showAllStaffHref,
} from './lib/staff-filters';
import { listStaff } from './lib/staff.server';

export async function StaffListPage({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  const filters = parseStaffFilters(await searchParams);
  const [restaurants, staff] = await Promise.all([
    listRestaurants(),
    listStaff({ restaurantId: filters.restaurantId, active: activeFlag(filters.status) }),
  ]);

  const header = (
    <PageHeader
      title={t.staff.title}
      action={
        restaurants.length > 0 ? (
          <Button href={newStaffHref}>
            <span className="md:hidden">{t.staff.addShort}</span>
            <span className="hidden md:inline">{t.staff.addLong}</span>
          </Button>
        ) : undefined
      }
    />
  );

  if (restaurants.length === 0) {
    return (
      <>
        {header}
        <StateMessage
          icon={<StaffIcon className="size-8" />}
          title={t.staff.needRestaurantTitle}
          action={<Button href={newRestaurantHref}>{t.staff.createRestaurant}</Button>}
        >
          {t.staff.needRestaurantBody}
        </StateMessage>
      </>
    );
  }

  return (
    <>
      {header}
      <StaffListFilters filters={filters} restaurants={restaurants} />
      {staff.length > 0 ? <StaffList staff={staff} /> : <EmptyStaff filters={filters} />}
    </>
  );
}

async function EmptyStaff({ filters }: { filters: ReturnType<typeof parseStaffFilters> }) {
  // Filters hide people only if there are any: ask for everyone before saying there is no staff.
  const anyoneExists = hasStaffFilters(filters) ? (await listStaff()).length > 0 : false;
  if (anyoneExists) {
    return (
      <StateMessage
        icon={<StaffIcon className="size-8" />}
        title={t.staff.noMatchTitle}
        action={
          <Button variant="ghost" href={showAllStaffHref(filters)}>
            {t.staff.showAll}
          </Button>
        }
      />
    );
  }
  return (
    <StateMessage
      icon={<StaffIcon className="size-8" />}
      title={t.staff.emptyTitle}
      action={<Button href={newStaffHref}>{t.staff.addLong}</Button>}
    />
  );
}
