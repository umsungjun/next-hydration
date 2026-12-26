import { watchHydration, type HydrationMismatch } from 'next-hydration';

declare global {
  interface Window {
    __mismatches: HydrationMismatch[];
  }
}

window.__mismatches = [];
watchHydration({
  onMismatch: (mismatch) => window.__mismatches.push(mismatch),
});
