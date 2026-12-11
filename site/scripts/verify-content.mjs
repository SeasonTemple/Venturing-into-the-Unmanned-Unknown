// 独立校验「正文零改写」+ llms.txt / llms-full.txt 完整性 + 构建产物（若 dist/ 存在）。
// 不复用 sync.mjs 的解析函数，直接按字节对比源 SKILL.md 与生成文件。
import { existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cfg, repoRoot, BASE, chapterSlug } from '../site.config.mjs';

const siteDir = fileURLToPath(new URL('../', import.meta.url));
const docs = resolve(siteDir, 'src/content/docs');
const genDir = resolve(siteDir, 'src/generated');
const distDir = resolve(siteDir, 'dist');
const sha = (b) => createHash('sha256').update(b).digest('hex').slice(0, 16);
let bad = 0;

const bodies = [];
for (const c of cfg.chapters) {
  const srcPath = resolve(repoRoot, 'skills', c.skill, 'SKILL.md');
  const src = readFileSync(srcPath);
  const gen = readFileSync(resolve(docs, chapterSlug(c) + '.md'));

  // 源：去 BOM、去 frontmatter、去首个 H1 及其后空行。
  let s = src.toString('latin1').replace(/^\xEF\xBB\xBF/, '');
  const fm = /^---[ \t]*\r?\n[\s\S]*?\r?\n---[ \t]*(?:\r?\n|$)/.exec(s);
  if (fm) s = s.slice(fm[0].length);
  const h1 = /^(?:[ \t]*\r?\n)*# [^\n]*\n/.exec(s);
  const srcBody = s.slice(h1[0].length).replace(/^(?:[ \t]*\r?\n)+/, '');

  // 生成：去掉 Starlight frontmatter。
  const g = gen.toString('latin1');
  const gfm = /^---\n[\s\S]*?\n---\n\n/.exec(g);
  const genBody = g.slice(gfm[0].length);

  const same = genBody === srcBody;
  const h1Count = (genBody.match(/^# /gm) || []).length;
  const srcAllH1 = (s.match(/^# /gm) || []).length;
  const ok = same && h1Count === srcAllH1 - 1;
  if (!ok) bad++;
  bodies.push({ c, utf8: Buffer.from(srcBody, 'latin1').toString('utf8').replace(/\r\n/g, '\n').trim() });
  console.log(
    (ok ? 'OK  ' : 'FAIL') + ' ' + chapterSlug(c).padEnd(4) + ' bodyBytes=' + String(genBody.length).padEnd(6) +
      ' sha256[:16]=' + sha(Buffer.from(genBody, 'latin1')) + '/' + sha(Buffer.from(srcBody, 'latin1')) +
      ' removedH1=' + JSON.stringify(Buffer.from(h1[0].trim(), 'latin1').toString('utf8')) +
      ' leftoverLinesStartingWith"# "=' + h1Count + '(src ' + (srcAllH1 - 1) + ')',
  );
}

// 校验 src/generated/llms.txt 与 llms-full.txt 覆盖全部章节且与正文一致。
const llmsTxt = readFileSync(resolve(genDir, 'llms.txt'), 'utf8');
const llmsFull = readFileSync(resolve(genDir, 'llms-full.txt'), 'utf8');
for (const { c, utf8 } of bodies) {
  const slug = chapterSlug(c);
  if (!llmsTxt.includes(`/${slug}/)`)) { console.error(`FAIL llms.txt 缺少章节链接: ${slug}`); bad++; }
  if (!llmsFull.includes(utf8)) { console.error(`FAIL llms-full.txt 缺少或改写了章节正文: ${slug}`); bad++; }
}

// 若 dist/ 存在，同时验证站点构建产物（全部章节、llms*、Pagefind 与子路径前缀）。
if (existsSync(distDir)) {
  const mustExist = [
    'index.html',
    'llms.txt',
    'llms-full.txt',
    'pagefind/pagefind.js',
    ...cfg.chapters.map((c) => `${chapterSlug(c)}/index.html`),
  ];
  for (const rel of mustExist) {
    if (!existsSync(resolve(distDir, rel))) { console.error(`FAIL dist 缺少构建产物: ${rel}`); bad++; }
  }
  if (existsSync(resolve(distDir, 'llms.txt')) && readFileSync(resolve(distDir, 'llms.txt'), 'utf8') !== llmsTxt) {
    console.error('FAIL dist/llms.txt 与 src/generated/llms.txt 不一致'); bad++;
  }
  if (existsSync(resolve(distDir, 'llms-full.txt')) && readFileSync(resolve(distDir, 'llms-full.txt'), 'utf8') !== llmsFull) {
    console.error('FAIL dist/llms-full.txt 与 src/generated/llms-full.txt 不一致'); bad++;
  }
  const indexHtml = readFileSync(resolve(distDir, 'index.html'), 'utf8');
  if (!indexHtml.includes(`href="${BASE}/_astro/`)) {
    console.error(`FAIL dist/index.html 缺少子路径资源前缀 ${BASE}/_astro/`); bad++;
  }
  const firstSlug = chapterSlug(cfg.chapters[0]);
  const lastSlug = chapterSlug(cfg.chapters.at(-1));
  const lastHtml = readFileSync(resolve(distDir, lastSlug, 'index.html'), 'utf8');
  if (!lastHtml.includes(`href="${BASE}/${firstSlug}/"`)) {
    console.error(`FAIL dist/${lastSlug}/index.html 缺少带 base 的章节链接 ${BASE}/${firstSlug}/`); bad++;
  }
}

if (bad) { console.error(`verify-content 失败：${bad} 项问题`); process.exit(1); }
console.log(`全部 ${cfg.chapters.length} 章：正文零改写、llms.txt / llms-full.txt 与构建产物校验通过`);
