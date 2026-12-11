// Local static server for built site/dist used by browser check suites.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BASE } from '../site.config.mjs';

const siteDir = fileURLToPath(new URL('../', import.meta.url));
const dist = resolve(siteDir, 'dist');
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.mjs': 'text/javascript',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.txt': 'text/plain; charset=utf-8',
  '.wasm': 'application/wasm',
};
const bounded = (base, p) => {
  const file = resolve(base, '.' + p);
  if (!file.startsWith(base + sep)) throw Error('Invalid path');
  return file;
};

createServer(async (req, res) => {
  try {
    if (req.method !== 'GET') { res.writeHead(405).end(); return; }
    const url = new URL(req.url, 'http://127.0.0.1');
    let p = decodeURIComponent(url.pathname);
    if (p === '/') p = BASE + '/';
    if (!p.startsWith(BASE + '/')) { res.writeHead(404).end('Not Found'); return; }
    const rel = p.slice(BASE.length);
    const file = bounded(dist, rel.endsWith('/') ? rel + 'index.html' : rel);
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(body);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Site build artifact unavailable; run npm run build first.');
  }
}).listen(4395, '127.0.0.1', () => process.stdout.write('Site preview: http://127.0.0.1:4395' + BASE + '/\n'));
