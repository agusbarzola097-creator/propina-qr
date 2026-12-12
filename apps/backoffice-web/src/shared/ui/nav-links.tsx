'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { focusRing } from './styles';

export interface NavItem {
  readonly href: string;
  readonly label: string;
  readonly icon: ReactNode;
}

interface NavLinksProps {
  readonly items: readonly NavItem[];
  readonly layout: 'tabs' | 'sidebar';
}

function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

const TAB = 'relative flex h-tabbar flex-1 flex-col items-center justify-center gap-1 text-xs';
const SIDE = 'flex h-11 items-center gap-3 rounded-control px-3';

export function NavLinks({ items, layout }: NavLinksProps) {
  const pathname = usePathname();
  const isTabs = layout === 'tabs';
  return (
    <ul className={isTabs ? 'flex' : 'flex flex-col gap-1'}>
      {items.map((item) => {
        const active = isActive(pathname, item.href);
        const tone = isTabs
          ? active
            ? 'font-semibold text-ink'
            : 'font-medium text-ink-subtle'
          : active
            ? 'bg-sunken font-semibold text-ink'
            : 'font-medium text-ink hover:bg-sunken/60';
        return (
          <li key={item.href} className={isTabs ? 'flex-1' : ''}>
            <Link
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={`${isTabs ? TAB : SIDE} ${tone} ${focusRing} focus-visible:-outline-offset-2`}
            >
              {isTabs && active ? <span className="absolute inset-x-0 top-0 h-0.5 bg-ink" /> : null}
              <span className={isTabs ? 'size-6' : 'size-5'}>{item.icon}</span>
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
