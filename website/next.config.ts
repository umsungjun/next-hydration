import type { NextConfig } from 'next';
import path from 'node:path';
import { BASE_PATH } from './lib/site';

const nextConfig: NextConfig = {
  output: 'export',
  basePath: BASE_PATH,
  trailingSlash: true,
  // The library is linked from one folder up, so Turbopack needs the repository as its root.
  turbopack: { root: path.resolve('..') },
};

export default nextConfig;
