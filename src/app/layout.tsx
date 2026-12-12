// Root layout — provides the required <html> and <body> wrapper for Next.js.
// Public pages get their font/styling from [locale]/layout.tsx (nested).
// Admin pages get their styling from admin-hck-2025/layout.tsx (nested).
import { BRAND } from '@/lib/brand';
import type { Viewport } from 'next';
import './globals.css';

export const viewport: Viewport = {
  themeColor: BRAND.blue600,
  width: 'device-width',
  initialScale: 1,
  // Lets the installed app draw under the notch; app chrome adds safe-area padding
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
