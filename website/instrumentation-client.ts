import { watchHydration } from 'next-hydration';
import { showOverlay } from 'next-hydration/overlay';
import { recordMismatch } from './lib/mismatches';

// The default log, so visitors can check the report against React's own error in the console.
watchHydration();
watchHydration({
  onMismatch: location.pathname.includes('/demo/')
    ? showOverlay
    : recordMismatch,
});
