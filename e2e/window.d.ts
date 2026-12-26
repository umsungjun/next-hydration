import type { HydrationMismatch } from '../src/index';

declare global {
  interface Window {
    __mismatches: HydrationMismatch[];
    __reactErrors: number;
    __searchTime: number;
  }
}
