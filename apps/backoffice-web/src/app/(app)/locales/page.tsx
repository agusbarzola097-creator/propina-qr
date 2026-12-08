import type { Metadata } from 'next';
import { RestaurantsPage } from '@/features/restaurants/restaurants-page';

export const metadata: Metadata = { title: 'Locales' };

export default function Page() {
  return <RestaurantsPage />;
}
