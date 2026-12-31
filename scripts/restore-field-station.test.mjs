// Exercises the handoff without credentials, a live release or actual review artwork.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync,
  readdirSync, rmSync, unlinkSync, writeFileSync,
} from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { restoreReview } from './restore-field-station.mjs';

const repo = fileURLToPath(new URL('../', import.meta.url));

function sandbox(t) {
  const parent = join(repo, '.scratch');
  mkdirSync(parent, { recursive: true });
  const root = mkdtempSync(join(parent, 'restore-test-'));
  t.after(() => {
    assert.equal(dirname(root), parent);
    assert.ok(basename(root).startsWith('restore-test-'));
    rmSync(root, { recursive: true, force: true });
  });
  return root;
}

function fixture(t) {
  const base = sandbox(t);
  const root = join(base, '.scratch');
  const asset = 'figure-eight/standing/eight.png';
  const source = 'figure-eight/standing/standing-eight.ora';
  mkdirSync(dirname(join(base, asset)), { recursive: true });
  writeFileSync(join(base, asset), Buffer.from([0, 255, 13, 10]));
  writeFileSync(join(base, source), 'original');
  const bytes = execFileSync('tar', ['-czf', '-', '-C', base, 'figure-eight'], { windowsHide: true });
  const pack = { asset: 1, name: 'sample.tar.gz', count: 2,
    hash: createHash('sha256').update(bytes).digest('hex') };
  return { root, pack, bytes, asset: join(root, asset), source: join(root, source) };
}

const offline = () => assert.fail('恢复已校验的缓存不应再下载');

test('换机恢复后可离线重跑并补回缺失文件，保留本地画稿', t => {
  const { root, pack, bytes, asset, source } = fixture(t);
  restoreReview(root, pack, () => bytes);
  assert.deepEqual(readFileSync(asset), Buffer.from([0, 255, 13, 10]));
  assert.equal(readFileSync(source, 'utf8'), 'original');
  restoreReview(root, pack, offline);
  unlinkSync(asset);
  restoreReview(root, pack, offline);
  assert.deepEqual(readFileSync(asset), Buffer.from([0, 255, 13, 10]));
  writeFileSync(source, 'artist edits');
  unlinkSync(asset);
  assert.throws(() => restoreReview(root, pack, offline), /保留本地文件/);
  assert.equal(readFileSync(source, 'utf8'), 'artist edits');
  assert.equal(existsSync(asset), false);
  assert.deepEqual(readdirSync(join(root, 'field-handoff')), [pack.name]);
});

test('下载损坏、文件数不符或缓存被替换时不写入评审目录中的文件', t => {
  const { root, pack, bytes, asset, source } = fixture(t);
  const cache = join(root, 'field-handoff', pack.name);
  assert.throws(() => restoreReview(root, pack, () => Buffer.from('broken')), /SHA-256/);
  assert.equal(existsSync(cache), false);
  assert.throws(() => restoreReview(root, { ...pack, count: 3 }, () => bytes), /数量不符/);
  writeFileSync(cache, 'modified');
  assert.throws(() => restoreReview(root, pack, offline), /保留本地文件/);
  assert.equal(readFileSync(cache, 'utf8'), 'modified');
  assert.equal(existsSync(asset) || existsSync(source), false);
});

test('水弯离线构建只读取旧贴图，八向静态稿和动作 11 只出现在评审页', t => {
  const root = sandbox(t);
  const prototype = 'prototypes/field-station';
  const build = join(root, prototype, 'build-bend.mjs');
  const output = file => readFileSync(join(root, '.scratch/output', file), 'utf8');
  const run = () => execFileSync(process.execPath, [build], { cwd: root, windowsHide: true });
  mkdirSync(dirname(build), { recursive: true });
  for (const name of readdirSync(join(repo, prototype))) {
    if (/^(?:bend(?:-[a-z]+)?\.(?:mjs|html|css)|(?:build-bend|companion|sound)\.mjs)$/.test(name)) {
      copyFileSync(join(repo, prototype, name), join(root, prototype, name));
    }
  }
  mkdirSync(join(root, 'site/public/meadow'), { recursive: true });
  writeFileSync(join(root, 'site/public/meadow/hero-v04.webp'), 'hero');
  writeFileSync(join(root, prototype, 'water-bend.webp'), 'bend');
  run();
  assert.doesNotMatch(output('bend.html'), /id="views"|id="portrait"|__HERO__|__BEND__|\/\*MODULE\*\//);
  assert.doesNotMatch(output('bend-figure.html'), /href=|\.\.\/field-character\//);
  const figures = join(root, '.scratch/figure-eight');
  const assets = ['turn.png', 'portrait.png', 'standing/field-station-eight.png',
    'portrait-retouch.png', 'motion-11/preview.html'];
  for (const name of assets) {
    mkdirSync(dirname(join(figures, name)), { recursive: true });
    writeFileSync(join(figures, name), name);
  }
  run();
  const game = output('bend.html');
  for (const [i, name] of assets.entries()) {
    assert.equal(game.includes(Buffer.from(name).toString('base64')), i < 2, name);
  }
  assert.doesNotMatch(game, /motion-11|portrait-retouch|standing\//);
  assert.match(output('bend-figure.html'), /href="\.\.\/figure-eight\/motion-11\/preview.html"/);
  assert.match(output('bend-figure.html'), /href="\.\.\/figure-eight\/standing\/field-station-eight.png"/);
});
