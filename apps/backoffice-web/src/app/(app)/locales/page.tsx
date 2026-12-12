import type { Metadata } from 'next';
import { t } from '@/i18n';
import { RestaurantsPage } from '@/features/restaurants/restaurants-page';

export const metadata: Metadata = { title: t.restaurants.title };

export default function Page() {
  return <RestaurantsPage />;
}
