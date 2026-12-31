import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { plates, restoreField } from '../../scripts/restore-field-station.mjs';
import { BASE, ORIGIN, cfg, chapterSlug } from '../../site/site.config.mjs';

// The normal build stays offline. Only an explicit restore needs GitHub CLI.
const here = new URL('.', import.meta.url);
const read = path => readFileSync(new URL(path, here), 'utf8').replaceAll('\r\n', '\n');
const dataUrl = (type, bytes) => 'data:' + type + ';base64,' + bytes.toString('base64');
const image = path => dataUrl('image/' + path.split('.').pop(), readFileSync(new URL(path, here)));
const meadow = '../../site/public/meadow/';
const book = ORIGIN + BASE;
const art = id => '../../.scratch/pines/' + id + '.png';

if (process.argv.includes('--restore')) {
  restoreField();
  await import('./build-bend.mjs');
}

const available=plates.every(id=>existsSync(new URL(art(id),here)));
const data = {
  pines:available?Object.fromEntries(plates.map(id=>[id,image(art(id))])):null,
  mask: image(meadow + 'motion-mask-v03.png'),
  sky: image(meadow + 'sky-loop-v01.webp'),
  chapters: Object.fromEntries(cfg.chapters.map(c => [c.order, {
    title: c.title, label: c.label, url: book + '/' + chapterSlug(c) + '/',
  }])),
};

// The imports are standalone browser modules. Keep their own scopes
// and export declarations intact even when opening the result via file://.
function bundle(file) {
  const url = new URL(file, here);
  return read(url).replace(/^(import .+ from )'([.][^']+\.mjs)';$/gm,
    (_, prefix, path) => prefix + "'" + dataUrl('text/javascript', Buffer.from(bundle(new URL(path, url)))) + "';");
}
const game = bundle('together.mjs');
if (/^import (?!.*from 'data:)/m.test(game)) throw new Error('Unbundled browser import');
const parts = {
  '/* GAME */': game + '\nstart(' + JSON.stringify(data).replaceAll('<', '\\u003c') + ');',
  '/* STYLE */': read('together.css')+'\n'+read('atlas.css')+'\n'+read('grove.css'),
  __BASE__: book.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;'),
  __HOME__: image(meadow + 'hero-v04.webp'),
  __BEND__: image('water-bend.webp'),
  __FORD__: image('ford.webp'),
  __HILL__: image('hill.webp'),
  __BEYOND__: image('beyond.webp'),
  __FOLIO__: image('folio.webp'),
};
let html = read('together.html').replace(/__[A-Z]+__|\/\* [A-Z]+ \*\//g, key => {
  if (!Object.hasOwn(parts, key)) throw new Error('Missing resource ' + key);
  return parts[key];
});
if(!available){
  console.log('Local review paintings absent. Building the two baseline trials only. 如需完整交接，请加 --restore。');
  html=html.replace('松林来信</title>','逐迹原野</title>');
}
const output = '.scratch/output/field-station-together.html';
const dest = new URL('../../' + output, here);
mkdirSync(new URL('.', dest), {recursive: true});
writeFileSync(dest, html);
console.log(output);
