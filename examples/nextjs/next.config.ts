import type { NextConfig } from 'next';
import path from 'node:path';

const nextConfig: NextConfig = {
  // The library is linked from two folders up, so Turbopack needs the repository as its root.
  turbopack: { root: path.resolve('../..') },
};

export default nextConfig;
