import type { Metadata, Viewport } from 'next';
import './globals.css';
import { FirebaseProvider } from '@/components/FirebaseProvider';

export const viewport: Viewport = {
  themeColor: '#ffffff',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  title: 'Pedido Já — Pedidos por voz',
  description: 'Registre pedidos de tênis e roupas falando: o app preenche produto, marca, cor, tamanho e preço.',
  appleWebApp: { capable: true, statusBarStyle: 'default', title: 'Pedido Já' },
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: '/apple-touch-icon.png',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body suppressHydrationWarning>
        <FirebaseProvider>{children}</FirebaseProvider>
      </body>
    </html>
  );
}
