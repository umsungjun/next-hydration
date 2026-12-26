import type { ReactNode } from 'react';
import { Ticker } from './noise';

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <noscript>
          <style>{'.needs-js { display: none }'}</style>
        </noscript>
      </head>
      <body>
        <header>
          <a href="/">Home</a>
          <Ticker />
        </header>
        {/* React leaves scripts in place when it throws the rest of the body away. */}
        <script
          dangerouslySetInnerHTML={{ __html: "window.theme = 'light'" }}
        />
        {children}
      </body>
    </html>
  );
}
