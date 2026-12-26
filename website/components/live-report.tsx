'use client';

import { useSyncExternalStore } from 'react';
import { getFirstMismatch, subscribe } from '../lib/mismatches';

/** What next-hydration found on this very page. */
export default function LiveReport() {
  const mismatch = useSyncExternalStore(
    subscribe,
    getFirstMismatch,
    () => null
  );
  return (
    <dl className="report" aria-live="polite">
      <div>
        <dt>Element</dt>
        <dd>
          <code>{mismatch?.path ?? 'Waiting for React to hydrate'}</code>
        </dd>
      </div>
      <div className="from-server">
        <dt>Server sent</dt>
        <dd>
          <code>{mismatch?.server ?? '…'}</code>
        </dd>
      </div>
      <div className="from-browser">
        <dt>Browser rendered</dt>
        <dd>
          <code>{mismatch?.client ?? '…'}</code>
        </dd>
      </div>
    </dl>
  );
}
