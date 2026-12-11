// Headless Chrome CDP runner for site browser check suites (cross-platform macOS/Linux/Windows).
import { spawn, execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { resolve, sep, basename } from 'node:path';

const SUITES = [
  ['--reader-layout', './reader-layout-checks.mjs', '.lab/reader-layout'],
  ['--home-lifecycle', './home-lifecycle-checks.mjs', '.lab/home-lifecycle'],
  ['--home-soak', './home-soak-checks.mjs', process.argv.includes('--baseline') ? '.lab/home-soak-before' : '.lab/home-soak-after'],
  ['--reader-audit', './reader-audit.mjs', '.lab/reader-revision'],
  ['--home-notebook', './home-checks.mjs', '.lab/home-notebook'],
  ['--home-surface', './home-checks.mjs', '.lab/home-surface'],
  ['--home', './home-checks.mjs', '.lab/meadow-production'],
  ['--production', './journal-checks.mjs', '.lab/production-journal'],
];

const picked = SUITES.find(([flag]) => process.argv.includes(flag));
if (!picked) {
  console.error('Usage: node site/scripts/browser-check.mjs <' + SUITES.map(([f]) => f).join('|') + '>');
  process.exit(2);
}

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  ].filter(Boolean);
  for (const c of candidates) if (existsSync(c)) return c;
  throw Error('Chrome/Chromium binary not found; set CHROME_PATH');
}

const [, suiteModule, reportDirRel] = picked;
const reportFolder = resolve(reportDirRel);
await mkdir(reportFolder, { recursive: true });
const profile = await mkdtemp(resolve(reportFolder, 'browser-check-'));
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(findChrome(), [
  '--headless=new', '--no-first-run', '--no-default-browser-check', '--disable-extensions',
  '--remote-debugging-port=0', '--user-data-dir=' + profile, '--window-size=1440,960', 'about:blank',
], { windowsHide: true, stdio: 'ignore' });

let socket;
const startedAt = Date.now();
const report = { pass: false, checks: [], metrics: {}, consoleErrors: [] };
const check = (name, pass, detail) => report.checks.push({ name, pass: !!pass, ...(detail === undefined ? {} : { detail }) });

try {
  let port;
  for (let i = 0; i < 100; i++) {
    try { port = (await readFile(resolve(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0]; break; } catch { await pause(100); }
  }
  if (!port) throw Error('Owned Chrome failed to start');
  const tabs = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  socket = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((res, rej) => { socket.onopen = res; socket.onerror = rej; });

  let sequence = 0;
  const pending = new Map();
  socket.onmessage = (event) => {
    const value = JSON.parse(event.data);
    if (value.id) {
      const entry = pending.get(value.id);
      pending.delete(value.id);
      value.error ? entry?.reject(Error(value.error.message)) : entry?.resolve(value.result);
    }
    if (value.method === 'Runtime.exceptionThrown') report.consoleErrors.push(value.params.exceptionDetails.text);
    if (value.method === 'Runtime.consoleAPICalled' && value.params.type === 'error') {
      report.consoleErrors.push(value.params.args.map((a) => a.value || a.description).join(' '));
    }
  };
  const send = (method, params = {}) => new Promise((res, rej) => {
    const id = ++sequence;
    pending.set(id, { resolve: res, reject: rej });
    socket.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async (expression) => {
    const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw Error(JSON.stringify(result.exceptionDetails));
    return result.result.value;
  };
  const until = async (expression) => {
    for (let i = 0; i < 150; i++) { if (await evaluate(expression)) return; await pause(70); }
    throw Error('Timed out: ' + expression);
  };

  await send('Page.enable');
  await send('Runtime.enable');
  await (await import(suiteModule)).run({ send, evaluate, until, pause, check, report });
} catch (error) {
  report.fatal = error.stack;
} finally {
  socket?.close();
  if (process.platform === 'win32') {
    try { execFileSync('taskkill', ['/PID', String(chrome.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' }); } catch {}
  } else {
    try { chrome.kill('SIGTERM'); } catch {}
    await pause(250);
    try { process.kill(chrome.pid, 0); chrome.kill('SIGKILL'); } catch {}
  }
  await pause(200);
  if (!profile.startsWith(reportFolder + sep) || !basename(profile).startsWith('browser-check-')) throw Error('Unsafe profile cleanup path');
  for (let i = 0; i < 15; i++) { try { await rm(profile, { recursive: true, force: true }); break; } catch { await pause(150); } }
  report.metrics.durationMs = Date.now() - startedAt;
  report.pass = !report.fatal && report.checks.every((c) => c.pass);
  await writeFile(resolve(reportFolder, 'browser-report.json'), JSON.stringify(report, null, 2));
  if (process.argv.includes('--json')) {
    process.stdout.write(JSON.stringify(report, null, 2) + '\n');
  } else {
    const passed = report.checks.filter((c) => c.pass).length;
    const secs = (report.metrics.durationMs / 1000).toFixed(1);
    const lines = [`[${report.pass ? 'PASS' : 'FAIL'}] ${passed}/${report.checks.length} checks in ${secs}s | consoleErrors=${report.consoleErrors.length} | report=${reportFolder}`];
    if (!report.pass) {
      for (const c of report.checks) if (!c.pass) lines.push(`  FAIL: ${c.name}${c.detail === undefined ? '' : ' -> ' + JSON.stringify(c.detail)}`);
      if (report.consoleErrors.length) lines.push(`  CONSOLE: ${JSON.stringify(report.consoleErrors)}`);
      if (report.fatal) lines.push(`  FATAL: ${report.fatal}`);
    }
    process.stdout.write(lines.join('\n') + '\n');
  }
  if (!report.pass) process.exitCode = 1;
}
