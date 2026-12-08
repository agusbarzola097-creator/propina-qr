import type { Metadata } from 'next';
import { t } from '@/i18n';
import { RestaurantFormPage } from '@/features/restaurants/restaurant-form-page';

export const metadata: Metadata = { title: t.restaurants.editTitle };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <RestaurantFormPage restaurantId={id} />;
}
