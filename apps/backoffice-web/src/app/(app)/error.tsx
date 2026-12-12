'use client';

import { LoadError } from '@/shared/ui/load-error';

// A page's read failed: the shell stays around it.
export default function AppError({ reset }: { error: Error; reset: () => void }) {
  return <LoadError reset={reset} />;
}
