import type { ReactNode } from 'react';
import { PageShell } from '../../shared/ui/page-shell';

export default function TipLayout({ children }: { children: ReactNode }) {
  return <PageShell>{children}</PageShell>;
}
