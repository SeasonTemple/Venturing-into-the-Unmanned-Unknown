#!/usr/bin/env node
// 全仓内容、Skill、版本与站点元数据一致性的唯一校验入口。
// 本地提交前、CI（validate-skills.yml）与发版脚本（build_release_artifacts.sh verify）共用本脚本。
//
// 用法：
//   node scripts/validate.mjs [--tag=<TAG>]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];
const err = (msg) => errors.push(msg);

function parseArgs(argv) {
  let tag = '';
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--tag=')) tag = a.slice(6);
    else if (a === '--tag' && i + 1 < argv.length) tag = argv[++i];
    else err('未知参数: ' + a);
  }
  return { tag };
}

function readUtf8(rel) {
  return fs.readFileSync(path.join(root, rel), 'utf8').replace(/^\uFEFF/, '');
}

function parseFrontmatter(text, rel) {
  const norm = text.replace(/\r\n/g, '\n');
  const lines = norm.split('\n');
  if (lines[0]?.trimEnd() !== '---') {
    err(rel + ': 首行必须是 ---（缺少 YAML frontmatter）');
    return null;
  }
  const end = lines.findIndex((l, i) => i > 0 && l.trimEnd() === '---');
  if (end < 0) {
    err(rel + ': YAML frontmatter 未闭合');
    return null;
  }
  const fmLines = lines.slice(1, end);
  const bodyLines = lines.slice(end + 1);

  const scalar = (key) => {
    const re = new RegExp('^' + key + ':[ \\t]*(.*)$');
    const idx = fmLines.findIndex((l) => re.test(l));
    if (idx < 0) return { found: false, value: '' };
    const first = re.exec(fmLines[idx])[1].trim();
    if (/^[>|][+-]?$/.test(first)) {
      if (first[0] === '|') err(rel + ': ' + key + ' 使用了 | 块标量，站点读取器仅支持单行或 > 折叠标量');
      const parts = [];
      for (let j = idx + 1; j < fmLines.length && (/^[ \t]+\S/.test(fmLines[j]) || fmLines[j].trim() === ''); j++) {
        if (fmLines[j].trim()) parts.push(fmLines[j].trim());
      }
      const cjk = (ch) => ch > '\u2e80';
      const joined = parts.reduce((acc, p) => (!acc ? p : acc + (cjk(acc.at(-1)) || cjk(p[0]) ? '' : ' ') + p), '');
      return { found: true, value: joined };
    }
    return { found: true, value: first.replace(/^(["'])(.*)\1$/, '$2').trim() };
  };

  return { name: scalar('name'), description: scalar('description'), bodyLines };
}

function checkFences(lines, rel) {
  let fence = null;
  for (const line of lines) {
    const m = /^ {0,3}(`{3,}|~{3,})/.exec(line);
    if (!fence && m) fence = { ch: m[1][0], len: m[1].length };
    else if (fence && m && m[1][0] === fence.ch && m[1].length >= fence.len && line.trim() === m[1]) fence = null;
  }
  if (fence) err(rel + ': 围栏代码块未闭合');
}

function extractH2Headings(lines) {
  const headings = [];
  let fence = null;
  for (const line of lines) {
    const m = /^ {0,3}(`{3,}|~{3,})/.exec(line);
    if (!fence && m) { fence = { ch: m[1][0], len: m[1].length }; continue; }
    if (fence && m && m[1][0] === fence.ch && m[1].length >= fence.len && line.trim() === m[1]) { fence = null; continue; }
    if (fence) continue;
    const h2 = /^## +(.+?)[ \t]*$/.exec(line);
    if (h2) headings.push(h2[1]);
  }
  return headings;
}

// 与 site/scripts/sync.mjs 保持同一提取规则，保证首页卡片 blurb 不为空。
function computeBlurb(desc) {
  const BLURB_MAX = 40;
  const sents = desc.split('。').map((x) => x.trim()).filter(Boolean);
  const s = sents.slice(1).find((x) => !x.startsWith('当用户')) ?? (sents[0] ?? '').replace(/^[^：]*：/, '');
  const body = s.replace(/^(?:用于)?指导\s*Agent(?:\s*与团队)?\s*/, '');
  const fit = (parts, sep) => {
    let out = '';
    for (const p of parts) {
      const next = out ? out + sep + p : p;
      if ([...next].length > BLURB_MAX) break;
      out = next;
    }
    return out;
  };
  return fit(body.split('，'), '，') || fit(body.split('、'), '、');
}

async function main() {
  const { tag } = parseArgs(process.argv.slice(2));

  // 1. 必需根文件与目录
  const reqFiles = ['README.md', 'LICENSE', 'SKILL.md', 'CONTRIBUTING.md', 'book.config.json', 'CITATION.cff', 'THIRD_PARTY_NOTICES.md', 'template/SKILL.md'];
  const reqDirs = ['skills', 'templates', 'checklists'];
  for (const f of reqFiles) if (!fs.existsSync(path.join(root, f))) err('缺少必需文件: ' + f);
  for (const d of reqDirs) if (!fs.existsSync(path.join(root, d)) || !fs.statSync(path.join(root, d)).isDirectory()) err('缺少必需目录: ' + d);

  if (errors.length) {
    for (const e of errors) console.error('FAIL: ' + e);
    process.exit(1);
  }

  // 2. book.config.json 真源结构校验
  let cfg;
  try {
    cfg = JSON.parse(readUtf8('book.config.json'));
  } catch (e) {
    err('book.config.json JSON 解析失败: ' + e.message);
  }

  const chapters = Array.isArray(cfg?.chapters) ? cfg.chapters : [];
  if (!cfg || chapters.length === 0) err('book.config.json: chapters 必须是非空数组');
  for (const k of ['title', 'title_zh', 'slug', 'version']) {
    if (typeof cfg?.[k] !== 'string' || !cfg[k].trim()) err('book.config.json: 缺少非空字段 ' + k);
  }

  const seenOrder = new Set();
  const seenSkill = new Set();
  for (const [i, ch] of chapters.entries()) {
    for (const k of ['order', 'label', 'title', 'skill']) {
      if (typeof ch?.[k] !== 'string' || !ch[k].trim()) err(`book.config.json: chapters[${i}].${k} 必须是非空字符串`);
    }
    if (ch?.skill && !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(ch.skill)) err(`book.config.json: chapters[${i}].skill 非法: ${ch.skill}`);
    if (seenOrder.has(ch?.order)) err('book.config.json: order 重复: ' + ch.order);
    if (seenSkill.has(ch?.skill)) err('book.config.json: skill 重复: ' + ch.skill);
    if (ch?.order) seenOrder.add(ch.order);
    if (ch?.skill) seenSkill.add(ch.skill);
  }

  // 3. book.config.json <-> skills/ 双向对账
  const diskSkills = fs.readdirSync(path.join(root, 'skills'), { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();
  for (const s of seenSkill) if (!diskSkills.includes(s)) err(`book.config.json 声明了 ${s}，但 skills/${s} 不存在`);
  for (const s of diskSkills) if (!seenSkill.has(s)) err(`skills/${s} 存在，但未被 book.config.json 收录`);

  // 4. 逐章 SKILL.md + 根 SKILL.md 结构、frontmatter、H1、围栏与 blurb 校验
  const chapterHeadings = new Map();
  for (const ch of chapters) {
    const rel = `skills/${ch.skill}/SKILL.md`;
    if (!fs.existsSync(path.join(root, rel))) {
      err('缺少文件: ' + rel);
      continue;
    }
    const parsed = parseFrontmatter(readUtf8(rel), rel);
    if (!parsed) continue;
    if (!parsed.name.found || !parsed.name.value) err(rel + ': frontmatter 缺少 name');
    else if (parsed.name.value !== ch.skill) err(`${rel}: name='${parsed.name.value}' 与目录名 '${ch.skill}' 不一致`);
    if (!parsed.description.found || !parsed.description.value) err(rel + ': frontmatter 缺少非空 description');
    else if (!computeBlurb(parsed.description.value)) err(rel + ': 无法从 description 提取首页非空摘要（blurb）');

    const firstNonBlank = parsed.bodyLines.find((l) => l.trim() !== '');
    if (!firstNonBlank || !/^# +\S/.test(firstNonBlank)) err(rel + ': frontmatter 后的首个非空行必须是 H1（# 标题）');
    checkFences(parsed.bodyLines, rel);
    chapterHeadings.set('ch' + ch.order, extractH2Headings(parsed.bodyLines));
  }

  const rootSkillText = readUtf8('SKILL.md');
  const rootSkill = parseFrontmatter(rootSkillText, 'SKILL.md');
  if (rootSkill) {
    if (!rootSkill.name.found || !rootSkill.name.value) err('SKILL.md: frontmatter 缺少 name');
    if (!rootSkill.description.found || !rootSkill.description.value) err('SKILL.md: frontmatter 缺少非空 description');
    checkFences(rootSkill.bodyLines, 'SKILL.md');
  }
  for (const ch of chapters) {
    if (!rootSkillText.includes('`' + ch.skill + '`')) {
      err(`SKILL.md 路由表缺少章节技能: ${ch.skill}`);
    }
  }

  // 5. 版本一致性：book.config.json <-> README.md <-> CITATION.cff
  const cfgVer = cfg.version.trim();
  const normVer = (v) => v.replace(/^v/i, '');
  const readme = readUtf8('README.md');
  const verMarkers = [...readme.matchAll(/(?:版本[：:]\s*)?\*\*(v[0-9][0-9A-Za-z._-]*)\*\*/g)].map((m) => m[1]);
  const badges = [...readme.matchAll(/badge\/version-(v?[0-9][0-9.]*(?:--[0-9A-Za-z.]+)*)-/g)].map((m) => m[1].replace(/--/g, '-'));
  if (verMarkers.length === 0) err('README.md: 未找到版本号标记（如 版本：**v0.0.5**）');
  for (const v of verMarkers) if (v !== cfgVer) err(`README.md 版本号 '${v}' 与 book.config.json '${cfgVer}' 不一致`);
  if (badges.length === 0) err('README.md: 未找到版本徽章');
  for (const b of badges) if (b !== cfgVer) err(`README.md 版本徽章 '${b}' 与 book.config.json '${cfgVer}' 不一致`);

  const citation = readUtf8('CITATION.cff');
  const citVer = /^version:\s*["']?([^"'\r\n#]+)["']?/m.exec(citation)?.[1]?.trim();
  if (!citVer) err('CITATION.cff: 缺少 version 字段');
  else if (normVer(citVer) !== normVer(cfgVer)) err(`CITATION.cff version '${citVer}' 与 book.config.json '${cfgVer}' 不一致`);

  // 6. README.md 章节表与 book.config.json 一致性
  for (const ch of chapters) {
    const rowRe = new RegExp(`\\|\\s*${ch.order.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\|\\s*${ch.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\|\\s*\`${ch.skill}\`\\s*\\|`);
    if (!rowRe.test(readme)) err(`README.md 章节表与 book.config.json 不一致: 缺少 | ${ch.order} | ${ch.title} | \`${ch.skill}\` |`);
  }

  // 7. 站点 chapter-surveys.mjs 的 surveyTargets 与各章实际 H2 标题对账
  const surveyPath = path.join(root, 'site/src/scripts/journal/chapter-surveys.mjs');
  if (fs.existsSync(surveyPath)) {
    const mod = await import(pathToFileURL(surveyPath).href);
    for (const ch of chapters) {
      const slug = 'ch' + ch.order;
      if (!mod.chapterSurveys?.[slug]) err(`chapter-surveys.mjs: 缺少 chapterSurveys.${slug}`);
      if (!mod.surveyRoutes?.[slug]) err(`chapter-surveys.mjs: 缺少 surveyRoutes.${slug}`);
      const targets = mod.surveyTargets?.[slug];
      if (!Array.isArray(targets) || targets.length !== 3) {
        err(`chapter-surveys.mjs: surveyTargets.${slug} 必须包含 3 个目标标题关键词`);
        continue;
      }
      const h2s = chapterHeadings.get(slug) ?? [];
      for (const t of targets) {
        if (!h2s.some((h) => h.includes(t))) {
          err(`chapter-surveys.mjs: surveyTargets.${slug} 的 '${t}' 未命中 skills/${ch.skill}/SKILL.md 的任何 H2 标题（现有: ${h2s.join(' / ')}）`);
        }
      }
    }
  }

  // 8. 可选发版 TAG 校验
  if (tag) {
    if (!/^[0-9A-Za-z][0-9A-Za-z._-]*$/.test(tag)) {
      err(`非法 tag/ref '${tag}'：只允许字母数字与 . _ -，不能含 /`);
    } else {
      const notesRel = `docs/release-notes/${tag}.md`;
      const notesAbs = path.join(root, notesRel);
      if (fs.existsSync(notesAbs)) {
        if (!fs.readFileSync(notesAbs, 'utf8').trim()) err(`${notesRel} 存在但内容为空`);
        else console.log(`发布说明: ${notesRel}（将用 --notes-file 覆盖自动生成）`);
      } else {
        console.log(`发布说明: 没有 ${notesRel}，将使用 GitHub 自动生成`);
      }
    }
  }

  if (errors.length > 0) {
    for (const e of errors) console.error('FAIL: ' + e);
    console.error(`validate 失败：共 ${errors.length} 个问题`);
    process.exit(1);
  }

  console.log(`validate 通过：${chapters.length} 章 SKILL.md、根 SKILL.md、README.md、CITATION.cff、chapter-surveys.mjs 均与 book.config.json (${cfgVer}) 一致`);
}

main().catch((e) => {
  console.error('validate 异常: ' + (e?.stack || e));
  process.exit(1);
});
