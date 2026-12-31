// Only build-together --restore downloads data. Review materials stay outside Git.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  constants, copyFileSync, lstatSync, mkdirSync, mkdtempSync, readdirSync,
  readFileSync, rmSync, writeFileSync,
} from 'node:fs';
import { basename, dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

// Local review plates are deliberately excluded from the tracked tree.
const paintings = {
  mill: [958281093, '15c117f860d3ac3b0463c7397bb5523ad76cb4f47d4f3d64a07f5acba99e42b0'],
  dome: [958281101, '11e4866e36922d35111b2742e88fc315fcad95d080ca820ac2d39261848afbb4'],
  bell: [958281109, '20799ba7a10f7f569ad535545a657367e1f9336b24ccbd68c32cd6ce8fda06ad'],
  kite: [958281102, '3545b21fe75937bbe17c965a93931fdae83a30764d17001579cfa21b415b4481'],
  evening: [958281037, '42ea0f79a5c0ffef5d6234d3073199083ed8eee32a7cc2449f29415a6609a13a'],
};
export const plates = Object.keys(paintings);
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

// Draft 505060942. Authenticate the entire archive before invoking the system tar.
const review = {
  name: 'field-bend-motion11-20261231.tar.gz',
  asset: 976698692,
  hash: 'b369ba37573910f1a88ea9e17b0d6594cd27b03204ccede8ec389eac863d44a2',
  count: 97,
};

const sha256 = data => createHash('sha256').update(data).digest('hex');
const stat = path => lstatSync(path, { throwIfNoEntry: false });

function folder(path) {
  const entry = stat(path);
  if (!entry) mkdirSync(path);
  else if (!entry.isDirectory()) throw new Error(basename(path) + ' 不是普通目录。已停止恢复。');
}

function missing(path, expected) {
  const entry = stat(path);
  if (!entry) return true;
  if (!entry.isFile() || sha256(readFileSync(path)) !== expected) {
    throw new Error(relative(process.cwd(), path) + ' 与交接资料不同。已保留本地文件，请先另存后再恢复。');
  }
  return false;
}

function download(id, name) {
  const endpoint = 'repos/SeasonTemple/Venturing-into-the-Unmanned-Unknown/releases/assets/' + id;
  console.log('正在恢复 ' + name);
  try {
    return execFileSync('gh', ['api', '--hostname', 'github.com', endpoint,
      '-H', 'Accept: application/octet-stream'], {
      maxBuffer: 128 * 1024 * 1024, timeout: 600000, windowsHide: true,
    });
  } catch {
    throw new Error('无法下载 ' + name + '。请检查 GitHub CLI、gh auth status、网络与仓库草稿访问权限。');
  }
}

function restoreFiles(dir, files, fetchAsset) {
  folder(dir);
  const pending = Object.entries(files).filter(([name, [, hash]]) => missing(join(dir, name), hash));
  const verified = pending.map(([name, [id, hash]]) => {
    const data = fetchAsset(id, name);
    if (sha256(data) !== hash) throw new Error(name + ' 的 SHA-256 校验失败，未写入。');
    return {name, data};
  });
  for (const {name, data} of verified) writeFileSync(join(dir, name), data, {flag: 'wx'});
  console.log(Object.keys(files).length + ' 份文件校验通过，已恢复 ' + verified.length + ' 份。');
}

// Compare the entire batch before copying. Never execute downloaded scripts,
// install skills globally or replace an artist's existing working copy.
export function restoreReview(root, pack = review, fetchAsset = download) {
  folder(root);
  const cache = join(root, 'field-handoff');
  restoreFiles(cache, {[pack.name]: [pack.asset, pack.hash]}, fetchAsset);
  const staging = mkdtempSync(join(cache, 'unpack-'));
  try {
    try {
      execFileSync('tar', ['-xzf', join(cache, pack.name), '-C', staging], {windowsHide: true});
    } catch {
      throw new Error('解包失败。请确认系统 tar 可用，再重试恢复，已校验的压缩包仍在 .scratch/field-handoff/。');
    }
    const pending = [];
    let files = 0;
    for (const item of readdirSync(staging, {recursive: true})) {
      const src = join(staging, item);
      const dest = join(root, item);
      const type = stat(src);
      if (type.isDirectory()) continue;
      const parts = item.split(sep);
      if (!type.isFile() || !['figure-eight', 'bend-proof', 'field-skills', 'output'].includes(parts[0])) {
        throw new Error('意外的交接文件 ' + item);
      }
      let parent = root;
      for (const dir of parts.slice(0, -1)) {
        parent = join(parent, dir);
        folder(parent);
      }
      if (missing(dest, sha256(readFileSync(src)))) pending.push({src, dest});
      files++;
    }
    if (files !== pack.count) throw new Error('交接文件数量不符，未写入。');
    for (const {src, dest} of pending) copyFileSync(src, dest, constants.COPYFILE_EXCL);
    console.log('水弯与人物评审共 ' + files + ' 份文件，已恢复 ' + pending.length + ' 份。');
  } finally {
    if (dirname(staging) === cache && basename(staging).startsWith('unpack-')) {
      rmSync(staging, {recursive: true, force: true});
    }
  }
}

export function restoreField() {
  const root = fileURLToPath(new URL('../.scratch', import.meta.url));
  folder(root);
  restoreFiles(join(root, 'pines'), Object.fromEntries(plates.map(id => [id + '.png', paintings[id]])), download);
  restoreFiles(join(root, 'field-references'), references, download);
  const actor = join(root, 'field-character');
  restoreFiles(actor, character, download);
  restoreFiles(join(actor, 'v16a-review'), cutoutReview, download);
  restoreReview(root);
  console.log('独立动作评审 .scratch/figure-eight/motion-11/preview.html（未接入试玩）');
}
