import type { Metadata, Viewport } from 'next';
import { Archivo, Martian_Mono } from 'next/font/google';
import type { ReactNode } from 'react';
import { SITE_URL } from '../lib/site';
import './globals.css';

const archivo = Archivo({
  subsets: ['latin'],
  axes: ['wdth'],
  variable: '--font-text',
});
const martianMono = Martian_Mono({
  subsets: ['latin'],
  axes: ['wdth'],
  variable: '--font-code',
});

const title = 'next-hydration: find the element behind React error #418';
const description =
  'In production, React says hydration failed but not where. next-hydration reports the element, what the server sent and what the browser rendered. For Next.js, about 2 kB, no dependencies.';

export const metadata: Metadata = {
  metadataBase: new URL(`${SITE_URL}/`),
  title: { default: title, template: '%s | next-hydration' },
  description,
  openGraph: {
    type: 'website',
    siteName: 'next-hydration',
    images: [
      {
        url: `${SITE_URL}/og.png`,
        width: 1200,
        height: 630,
        alt: 'The same time printed twice in two inks that do not line up',
      },
    ],
  },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = {
  themeColor: '#f6f9fe',
  colorScheme: 'light',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${archivo.variable} ${martianMono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
