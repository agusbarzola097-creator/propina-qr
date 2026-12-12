import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { t } from '@/i18n';
import './globals.css';

export const metadata: Metadata = {
  title: { default: t.brand, template: `%s · ${t.brand}` },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <body className="bg-canvas font-sans text-base text-ink antialiased">{children}</body>
    </html>
  );
}
