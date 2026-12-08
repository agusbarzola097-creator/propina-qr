import type { Metadata } from 'next';
import { RestaurantFormPage } from '@/features/restaurants/restaurant-form-page';

export const metadata: Metadata = { title: 'Agregar local' };

export default function Page() {
  return <RestaurantFormPage />;
}
