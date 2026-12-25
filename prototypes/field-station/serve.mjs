import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';

const files = new Map([
  ['/approach.css', './approach.css'],
  ['/desk.js', './desk.js'],
  ['/field.css', './field.css'],
  ['/game.js', './game.js'],
  ['/hike.mjs', './hike.mjs'],
  ['/index.html', './index.html'],
  ['/outpost.mjs', './outpost.mjs'],
  ['/post.js', './post.js'],
  ['/prairie.mjs', './prairie.mjs'],
  ['/river.js', './river.js'],
  ['/rover.mjs', './rover.mjs'],
  ['/scenes.js', './scenes.js'],
  ['/shore.mjs', './shore.mjs'],
  ['/sound.mjs', './sound.mjs'],
  ['/surfaces.mjs', './surfaces.mjs'],
  ['/survey.css', './survey.css'],
  ['/three.module.js', '../../site/node_modules/three/build/three.module.js'],
  ['/three.core.js', '../../site/node_modules/three/build/three.core.js'],
  ['/hero-v04.webp', '../../site/public/meadow/hero-v04.webp'],
  ['/sky-loop-v01.webp', '../../site/public/meadow/sky-loop-v01.webp'],
]);
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.mjs': 'text/javascript',
  '.js': 'text/javascript',
  '.webp': 'image/webp',
};
createServer(async (req, res) => {
  const path = req.url.split('?')[0];
  const file = files.get(path === '/' ? '/index.html' : path);
  if (!file) return res.writeHead(404).end();
  try {
    const data = await readFile(new URL(file, import.meta.url));
    res.writeHead(200, { 'Content-Type': types[extname(file)] }).end(data);
  } catch {
    console.error('Cannot load', file);
    res.writeHead(500).end();
  }
}).listen(4617, '127.0.0.1', () => console.log('http://127.0.0.1:4617/'));
