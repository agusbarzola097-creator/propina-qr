'use client';

import { LoadError } from '@/shared/ui/load-error';

// Catches what the `(app)` layout's own read throws (e.g. `getAdmin()` with the bff down), which
// `(app)/error.tsx` sits below and cannot see.
export default function RootError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="min-h-dvh bg-canvas px-5 py-6">
      <LoadError reset={reset} />
    </main>
  );
}
