import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { BASE, ORIGIN, cfg, chapterSlug } from '../../site/site.config.mjs';

// The normal build stays offline. Only an explicit restore needs GitHub CLI.
const here = new URL('.', import.meta.url);
const read = path => readFileSync(new URL(path, here), 'utf8').replaceAll('\r\n', '\n');
const dataUrl = (type, bytes) => 'data:' + type + ';base64,' + bytes.toString('base64');
const image = path => dataUrl('image/' + path.split('.').pop(), readFileSync(new URL(path, here)));
const meadow = '../../site/public/meadow/';
const book = ORIGIN + BASE;
// Local review plates are deliberately excluded from the tracked tree.
const paintings = {
  mill: [958281093, '15c117f860d3ac3b0463c7397bb5523ad76cb4f47d4f3d64a07f5acba99e42b0'],
  dome: [958281101, '11e4866e36922d35111b2742e88fc315fcad95d080ca820ac2d39261848afbb4'],
  bell: [958281109, '20799ba7a10f7f569ad535545a657367e1f9336b24ccbd68c32cd6ce8fda06ad'],
  kite: [958281102, '3545b21fe75937bbe17c965a93931fdae83a30764d17001579cfa21b415b4481'],
  evening: [958281037, '42ea0f79a5c0ffef5d6234d3073199083ed8eee32a7cc2449f29415a6609a13a'],
};
const plates = Object.keys(paintings);
const art=id=>'../../.scratch/pines/'+id+'.png';
// These studies stay separate from the scenes bundled into the game.
const references = {
  'atmosphere-20261102.jpeg': [958307714, 'cc262dd4ced41928ff3fb2b240fa3b136138bdba31027e75fa09c586c574edde'],
  'cover-6.jpg': [958307767, '180f1ae9dec014c1e744ed2f94c9d9d6d323586cb78617d1ca6fc0a9f5efbfe4'],
  'contact.png': [958307750, 'ba4a4cce9b9816c5ac8f50d2fec160e1444e5b6475ee881ee161d1d310135d26'],
};

// Review evidence only. The layered identity source and the loaded still are distinct.
const character = {
  'actor-front.png': [958484108, '50dca05a7f13dd95e42ba2993094752215ee94b868924be79c148b66374c93af'],
  'actor-source.ora': [958484124, '3e5812f278e2a4acdc70be2469c60bd3ac393dd7f61f5b5855ec3e3c366761cf'],
  'loaded-still-edit01.jpg': [958484101, '1c05327d73f622d1a499d4b718d624154d0b7a53d5452f57990af6ec164d55cf'],
};
const cutoutReview = {
  'p0-loaded-down.png': [958484093, '70bd74334594e2d4397469b8de6d4185ccb2f36c499a368b6f578b533ff603e0'],
  'p0-loaded-down-104.png': [958484086, '9f692913fa618dd1c04eaa57528e63794069ff5f83cb9a1eb4ef321ae0920e9c'],
  'p0-loaded-down.ora': [958484165, '44a11f4d8ccacb93d46be24b4ab3e1e7953c651cbc66a03fdad8e688d37d8494'],
};

function restore(directory, files) {
  const missing = [];
  const hash = bytes => createHash('sha256').update(bytes).digest('hex');
  for (const [name, [asset, expected]] of Object.entries(files)) {
    const path = new URL(name, directory);
    if (!existsSync(path)) missing.push({name, path, asset, expected});
    else if (hash(readFileSync(path)) !== expected) {
      throw new Error(name + ' 与交接原图不同。已保留本地文件，请先另存后再恢复。');
    }
  }
  // Check the whole download before writing anything. Never overwrite local edits.
  const pending = missing.map(({name, path, asset, expected}) => {
    console.log('正在恢复 ' + name);
    const endpoint = 'repos/SeasonTemple/Venturing-into-the-Unmanned-Unknown/releases/assets/' + asset;
    let bytes;
    try {
      bytes = execFileSync('gh', ['api', '--hostname', 'github.com', endpoint,
        '-H', 'Accept: application/octet-stream'], {maxBuffer: 8 * 1024 * 1024, timeout: 120000});
    } catch {
      throw new Error('无法下载 ' + name + '。请检查 GitHub CLI、gh auth status、网络与仓库草稿访问权限。');
    }
    if (hash(bytes) !== expected) throw new Error(name + ' 的 SHA-256 校验失败，未写入。');
    return {path, bytes};
  });
  mkdirSync(directory, {recursive: true});
  for (const {path, bytes} of pending) writeFileSync(path, bytes, {flag: 'wx'});
  console.log(Object.keys(files).length + ' 份文件校验通过，已恢复 ' + pending.length + ' 份。');
}

if (process.argv.includes('--restore')) {
  restore(new URL('../../.scratch/pines/', here),
    Object.fromEntries(plates.map(id => [id + '.png', paintings[id]])));
  restore(new URL('../../.scratch/field-references/', here), references);
  const actor = new URL('../../.scratch/field-character/', here);
  restore(actor, character);
  restore(new URL('v16a-review/', actor), cutoutReview);
  console.log('交接资料已校验。人物评审进度见 docs/game/handoff.md，以下构建仅复现旧版。');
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
