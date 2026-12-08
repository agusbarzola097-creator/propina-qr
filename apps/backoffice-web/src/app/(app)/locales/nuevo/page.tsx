import type { Metadata } from 'next';
import { t } from '@/i18n';
import { RestaurantFormPage } from '@/features/restaurants/restaurant-form-page';

export const metadata: Metadata = { title: t.restaurants.addTitle };

export default function Page() {
  return <RestaurantFormPage />;
}
