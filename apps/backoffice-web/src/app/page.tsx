import { redirect } from 'next/navigation';
import { DEFAULT_LANDING_PATH } from '@/features/auth/lib/routes';

export default function HomePage() {
  redirect(DEFAULT_LANDING_PATH);
}
