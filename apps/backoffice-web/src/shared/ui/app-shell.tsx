import type { ReactNode } from 'react';
import { t } from '@/i18n';
import { BrandMark } from './brand-mark';
import { NavLinks, type NavItem } from './nav-links';

interface AppShellProps {
  readonly items: readonly NavItem[];
  readonly adminEmail: string;
  /** The sign-out control; the shell renders it in the top bar and in the sidebar. */
  readonly signOut: ReactNode;
  readonly children: ReactNode;
}

/** Top bar and bottom tabs below `lg`, a sidebar from `lg`. */
export function AppShell({ items, adminEmail, signOut, children }: AppShellProps) {
  return (
    <div className="min-h-dvh bg-canvas lg:pl-sidebar">
      <header className="sticky top-0 z-10 flex h-14 items-center justify-between border-b border-line bg-surface px-5 md:px-6 lg:hidden">
        <BrandMark />
        {signOut}
      </header>

      <aside className="fixed inset-y-0 left-0 hidden w-sidebar flex-col gap-6 border-r border-line bg-surface p-4 lg:flex">
        <div className="px-3 pt-2">
          <BrandMark />
        </div>
        <nav aria-label={t.common.mainNavigation} className="flex-1">
          <NavLinks items={items} layout="sidebar" />
        </nav>
        <div className="flex flex-col gap-2">
          <p className="truncate px-3 text-sm text-ink-muted">{adminEmail}</p>
          {signOut}
        </div>
      </aside>

      <main className="mx-auto max-w-content px-5 py-6 pb-[calc(var(--spacing-tabbar)+--spacing(6))] md:px-6 lg:px-8 lg:py-8 lg:pb-8">
        {children}
      </main>

      <nav
        aria-label={t.common.mainNavigation}
        className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] shadow-bar lg:hidden"
      >
        <NavLinks items={items} layout="tabs" />
      </nav>
    </div>
  );
}
