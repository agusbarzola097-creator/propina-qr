import { listRestaurants } from '@/features/restaurants/lib/restaurants.server';
import { newRestaurantHref } from '@/features/restaurants/lib/routes';
import { Button } from '@/shared/ui/button';
import { StaffIcon } from '@/shared/ui/icons';
import { PageHeader } from '@/shared/ui/page-header';
import { StateMessage } from '@/shared/ui/state-message';
import type { RawSearchParams } from '@/shared/url/search-params';
import { newStaffHref, staffListHref } from './lib/routes';
import { activeFlag, hasStaffFilters, parseStaffFilters } from './lib/staff-filters';
import { listStaff } from './lib/staff.server';
import { StaffList } from './staff-list';
import { StaffListFilters } from './staff-list-filters';

const SHOW_ALL_HREF = `${staffListHref}?estado=todos`;

export async function StaffListPage({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  const filters = parseStaffFilters(await searchParams);
  const [restaurants, staff] = await Promise.all([
    listRestaurants(),
    listStaff({ restaurantId: filters.restaurantId, active: activeFlag(filters.status) }),
  ]);

  const header = (
    <PageHeader
      title="Personal"
      action={
        restaurants.length > 0 ? (
          <Button href={newStaffHref}>
            <span className="md:hidden">Agregar</span>
            <span className="hidden md:inline">Agregar persona</span>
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
          title="Primero creá un local"
          action={<Button href={newRestaurantHref}>Crear local</Button>}
        >
          Cada persona pertenece a un local.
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
        title="No hay personas con estos filtros"
        action={
          <Button variant="ghost" href={SHOW_ALL_HREF}>
            Ver todo el personal
          </Button>
        }
      />
    );
  }
  return (
    <StateMessage
      icon={<StaffIcon className="size-8" />}
      title="Todavía no hay personal"
      action={<Button href={newStaffHref}>Agregar persona</Button>}
    />
  );
}
