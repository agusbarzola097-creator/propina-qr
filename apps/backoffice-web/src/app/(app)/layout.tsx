import type { ReactNode } from 'react';
import { getAdmin } from '@/features/auth/lib/auth.server';
import { LogoutButton } from '@/features/auth/components/logout-button';
import { restaurantsHref } from '@/features/restaurants/lib/routes';
import { staffListHref } from '@/features/staff/lib/routes';
import { summaryHref } from '@/features/summary/lib/routes';
import { tipsHref } from '@/features/tips/lib/routes';
import { t } from '@/i18n';
import { AppShell } from '@/shared/ui/app-shell';
import { RestaurantsIcon, StaffIcon, SummaryIcon, TipsIcon } from '@/shared/ui/icons';

const NAV_ITEMS = [
  { href: summaryHref, label: t.nav.summary, icon: <SummaryIcon className="size-full" /> },
  { href: tipsHref, label: t.nav.tips, icon: <TipsIcon className="size-full" /> },
  { href: staffListHref, label: t.nav.staff, icon: <StaffIcon className="size-full" /> },
  {
    href: restaurantsHref,
    label: t.nav.restaurants,
    icon: <RestaurantsIcon className="size-full" />,
  },
];

export default async function AppLayout({ children }: { children: ReactNode }) {
  const admin = await getAdmin();
  return (
    <AppShell items={NAV_ITEMS} adminEmail={admin.email} signOut={<LogoutButton />}>
      {children}
    </AppShell>
  );
}
