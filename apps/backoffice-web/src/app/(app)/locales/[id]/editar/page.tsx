import type { Metadata } from 'next';
import { RestaurantFormPage } from '@/features/restaurants/restaurant-form-page';

export const metadata: Metadata = { title: 'Editar local' };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <RestaurantFormPage restaurantId={id} />;
}
