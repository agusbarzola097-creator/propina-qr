import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Propina QR', template: '%s · Propina QR' },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <body className="bg-canvas font-sans text-base text-ink antialiased">{children}</body>
    </html>
  );
}
