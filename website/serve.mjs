// Serves the static export under the same base path as GitHub Pages.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const BASE = '/next-hydration';
const OUT = path.join(import.meta.dirname, 'out');
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml',
  '.txt': 'text/plain; charset=utf-8',
};

createServer(async (request, response) => {
  const { pathname } = new URL(request.url, 'http://localhost');
  const relative = pathname.startsWith(BASE)
    ? pathname.slice(BASE.length)
    : '/404.html';
  const file = path.join(
    OUT,
    relative.endsWith('/') || relative === ''
      ? `${relative}/index.html`
      : relative
  );
  try {
    const body = await readFile(file);
    response.setHeader('Content-Type', TYPES[path.extname(file)] ?? '');
    response.end(body);
  } catch {
    response.statusCode = 404;
    response.end(await readFile(path.join(OUT, '404.html')));
  }
}).listen(process.env.PORT ?? 3013);
