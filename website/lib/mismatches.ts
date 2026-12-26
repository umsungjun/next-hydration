import type { HydrationMismatch } from 'next-hydration';

let first: HydrationMismatch | null = null;
const listeners = new Set<() => void>();

export const recordMismatch = (mismatch: HydrationMismatch): void => {
  first ??= mismatch;
  listeners.forEach((listener) => listener());
};

export const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const getFirstMismatch = (): HydrationMismatch | null => first;
