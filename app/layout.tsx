import type { Metadata } from 'next';
import { Cormorant_Garamond, DM_Sans } from 'next/font/google';
import './globals.css';
import InstallBanner from '@/components/ui/InstallBanner';
import ServiceWorkerRegistrar from '@/components/ui/ServiceWorkerRegistrar';

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['400', '600', '700'],
  variable: '--font-display',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '600', '800'],
  variable: '--font-body',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Ifede — Love has arrived in Lagos',
  description:
    'Ifede is the relationship and dating app built for Lagos. Join the waitlist today and be among the first to connect.',
  keywords: ['dating', 'Lagos', 'Nigeria', 'relationships', 'Ifede'],
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Ifede',
  },
  openGraph: {
    title: 'Ifede — Love has arrived in Lagos',
    description:
      'Join the Ifede waitlist. The relationship app built for Lagos is coming soon.',
    url: 'https://ifede.com.ng',
    siteName: 'Ifede',
    locale: 'en_NG',
    type: 'website',
  },
};

export const viewport = {
  themeColor: '#f0a0b0',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
      </head>
      <body className={`${cormorant.variable} ${dmSans.variable} antialiased`}>
        {children}
        <InstallBanner />
        <ServiceWorkerRegistrar />
      </body>
    </html>
  );
}
