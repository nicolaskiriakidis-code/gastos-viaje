import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Travel Wallet',
  description: 'App para registrar gastos de viaje',
  manifest: '/manifest.json',
  appleWebApp: { capable: true, title: 'Travel Wallet', statusBarStyle: 'default' }
};

export const viewport: Viewport = { themeColor: '#0f172a', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="es"><body>{children}</body></html>;
}
