'use client';

import { useState } from 'react';
import { formatTime } from '../lib/time';

/** Breaks on purpose: the HTML holds the build time and the browser renders its own. */
export default function BrowserTime() {
  const [time] = useState(() => formatTime(new Date()));
  return (
    <time
      className="plate plate-browser"
      data-shifted={typeof window === 'undefined' ? undefined : ''}
    >
      {time}
    </time>
  );
}
