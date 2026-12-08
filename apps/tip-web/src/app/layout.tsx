import type { Metadata } from 'next';
import { t } from '../i18n';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = { title: t.brand };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
