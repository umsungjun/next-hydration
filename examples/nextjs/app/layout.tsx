import type { ReactNode } from 'react';
import { Ticker } from './noise';

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header>
          <a href="/">Home</a>
          <Ticker />
        </header>
        {children}
      </body>
    </html>
  );
}
