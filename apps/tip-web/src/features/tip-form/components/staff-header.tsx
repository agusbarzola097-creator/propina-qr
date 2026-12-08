import type { PublicStaff } from '@propina/bff-contract';
import { t } from '../../../i18n';
import { Avatar } from '../../../shared/ui/avatar';

export function StaffHeader({ staff }: { staff: PublicStaff }) {
  return (
    <header className="flex flex-col items-center pt-2 pb-6 text-center">
      <Avatar initials={staff.initials} imageUrl={staff.avatarUrl} size={72} mdSize={96} />
      <h1 className="mt-4 text-2xl font-semibold">{staff.displayName}</h1>
      <p className="mt-0.5 text-base text-ink-muted">
        {t.staff.inRestaurant(staff.restaurant.name)}
      </p>
    </header>
  );
}
