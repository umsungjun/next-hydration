'use client';

import { loadedAt } from '../lib/time';

interface BrowserTimeProps {
  builtAt: string;
}

/** Breaks on purpose: the HTML holds the build time and the browser renders its own. */
export default function BrowserTime({ builtAt }: BrowserTimeProps) {
  const isServer = typeof window === 'undefined';
  return (
    <time
      className="plate plate-browser"
      data-shifted={isServer ? undefined : ''}
    >
      {isServer ? builtAt : loadedAt}
    </time>
  );
}
