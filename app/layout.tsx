import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import './globals.css';

const cloud = localFont({
  src: [
    { path: '../public/fonts/Cloud-Light.otf', weight: '400', style: 'normal' },
    { path: '../public/fonts/Cloud-Bold.otf', weight: '700', style: 'normal' },
  ],
  variable: '--font-cloud',
  display: 'swap',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#05060A',
};

export const metadata: Metadata = {
  title: 'Vynthra',
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, statusBarStyle: 'black-translucent' },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={cloud.variable}>
      <body>{children}</body>
    </html>
  );
}
