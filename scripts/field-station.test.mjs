// Run with node --test scripts/field-station.test.mjs. No browser or site dependencies.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { review } from '../prototypes/field-station/admission.mjs';
import { createStation } from '../prototypes/field-station/handoff.mjs';

import { expedition, places, path as fieldPath, water } from '../prototypes/field-station/expedition.mjs';
import { makeDay, rank, sense, count } from '../prototypes/field-station/traces.mjs';
import { grove, chooseTrail } from '../prototypes/field-station/grove.mjs';
import { createScout, trial } from '../prototypes/field-station/scout.mjs';

import { createWalk, dist, dock, objects, free } from '../prototypes/field-station/bend.mjs';
import { project, unproject } from '../prototypes/field-station/bend-land.mjs';
import { standing } from '../prototypes/field-station/bend-figure.mjs';

import {suspension} from '../prototypes/field-station/bend-rover.mjs';
import {terrainHeight,submerged,verge} from '../prototypes/field-station/bend-ground.mjs';
import {skeleton} from '../prototypes/field-station/bend-walker.mjs';
import {costumePose} from '../prototypes/field-station/bend-costume.mjs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('项目指引能追到现有文件，手记所引章节与书籍配置一致', () => {
  const root = new URL('../docs/game/', import.meta.url);
  const pages = readdirSync(root, { recursive: true }).filter(file => file.endsWith('.md'));
  for (const file of pages) {
    const path = new URL(file.replaceAll('\\', '/'), root);
    for (const [, target] of readFileSync(path, 'utf8').matchAll(/\]\(([^)]+)\)/g)) {
      const link = new URL(target, path);
      if (link.protocol === 'file:') assert.ok(statSync(link).isFile(), file + ' → ' + target);
    }
  }
  const guide = read('docs/game/principles.md');
  for (const { skill, title, label } of JSON.parse(read('book.config.json')).chapters) {
    const link = '../../skills/' + skill + '/SKILL.md';
    assert.ok([title, label].some(name => guide.includes('[' + name + '](' + link + ')')), link);
  }
});

const batch = 'day1/R1/14:20';
const columns = [
  ['meter', 'float'], ['face', 'staff'], ['side', 'staff'], ['post', 'post'], ['base', 'pier'],
];
const labels = new Map([
  ['高', 'above'], ['低', 'below'], ['齐平', 'level'],
  ['对齐', 'aligned'], ['遮挡', 'hidden'], ['错位', 'shifted'],
]);
const goals = new Map([['数值', 'level'], ['横钉', 'post']]);

function submission(cells, goal = 'level') {
  const records = [];
  for (const [index, value] of cells.entries()) {
    if (value === '—') continue;
    const [kind, source] = columns[index];
    records.push({
      id: kind + '-1',
      kind,
      batch,
      source: 'R1/' + source,
      value: labels.get(value) ?? Number(value),
    });
  }
  return { batch, goal, records };
}

function conclusion({ status, value, reason, isolate }) {
  if (status === 'meter') return '设备 ' + value;
  if (status === 'staff') return '水尺 ' + value;
  if (status === 'post') {
    const mark = { above: '高于', level: '齐平', below: '低于' }[value];
    return '只记' + mark + (isolate ? '，仍隔离' : '');
  }
  assert.equal(status, 'hold');
  return { missing: '缺材料', datum: '待核基准', shifted: '隔离', post: '缺旁证', conflict: '冲突未解' }[reason];
}

// Keep the expected outcomes in the reviewable design table, independent of the evaluator.
const rows = read('docs/game/gameplay.md').split(/\r?\n/);
const splitRow = (line) => line.trim().split('|').slice(1, -1).map((cell) => cell.trim());
const head = rows.findIndex((line) =>
  splitRow(line).join('|') === '卡|委托|设备|正面|下游|横钉|安装线|工位结论',
);
assert.ok(head >= 0, 'Missing field station case table');
const cards = new Map();
for (const row of rows.slice(head + 2)) {
  if (!row.trim().startsWith('|')) break;
  const cells = splitRow(row);
  assert.equal(cells.length, 8, row);
  const [id, goal] = cells;
  assert.ok(!cards.has(id) && goals.has(goal) && cells.every(Boolean), row);
  assert.ok(cells.slice(2, 5).every(v => /^(?:—|\d+)$/.test(v)), row);
  assert.ok(['—', '高', '低', '齐平'].includes(cells[5]), row);
  assert.ok(['—', '对齐', '遮挡', '错位'].includes(cells[6]), row);
  const request = submission(cells.slice(2, 7), goals.get(goal));
  cards.set(id, request);
  test('工位复测 ' + id + ' · ' + cells[7], () => {
    const actual = review(request);
    assert.equal(conclusion(actual), cells[7]);
    assert.equal(actual.isolate, cells[6] === '错位');
    assert.deepEqual(actual.ids, request.records.map(r => r.id));
    // A repeated transmission cannot create new evidence or change a decision.
    assert.deepEqual(review({ ...request, records: [...request.records, ...request.records] }), actual);
    assert.equal(conclusion(review({ ...request, records: request.records.toReversed() })), cells[7]);
  });
}

test('对照卡每对只改变一个事实', () => {
  for (const pair of ['A1 A2', 'B0 B1', 'B1 B2', 'B1 B3', 'B1 B4', 'B1 B5', 'C1 C2', 'D1 D2', 'D2 D3', 'D3 D4']) {
    const [a, b] = pair.split(' ').map(id => cards.get(id));
    const facts = ({ goal, records }) =>
      [goal, ...columns.map(([key]) => records.find(r => r.kind === key)?.value)];
    const other = facts(b);
    assert.equal(facts(a).filter((v, i) => v !== other[i]).length, 1, pair);
  }
  assert.ok(cards.has('C3'), '保留反向冲突');
});

test('混批、来源不符、同号异文和坏读数均不能提交', () => {
  const valid = cards.get('B1');
  for (const bad of [null, {}, { ...valid, records: null }, { ...valid, batch: '' }]) {
    assert.deepEqual(review(bad), { status: 'invalid' });
  }
  const [first] = valid.records;
  for (const change of [
    { batch: 'day1/R1/14:25' }, { source: 'R2/float' }, { source: 'R1/staff' },
    { id: '' }, { value: 56 }, { value: null }, { value: NaN },
  ]) {
    const records = [{ ...first, ...change }, ...valid.records.slice(1)];
    if (change.value === 56) records.push(first);
    assert.equal(review({ ...valid, records }).status, 'invalid');
  }
  const unknown = { ...valid.records.at(-1), value: 'unverified' };
  assert.equal(review({ ...valid, records: [...valid.records.slice(0, -1), unknown] }).status, 'invalid');
  assert.equal(review({ ...valid, goal: 'rewrite' }).status, 'invalid');
});

test('范围观察不写数值，齐平不算没过，同尺冲突不投票', () => {
  const level = submission([60, 60, '—', '齐平', '对齐']);
  assert.equal(review(level).status, 'meter');
  const post = review({ ...level, goal: 'post' });
  assert.equal(post.status, 'post');
  assert.equal(post.value, 'level');
  assert.equal(review(submission([60, 60, '—', '高', '对齐'])).reason, 'conflict');
  assert.equal(review(submission([58, 58, 56, '低', '对齐'])).reason, 'conflict');
  assert.equal(review(submission([58, '—', 58, '低', '对齐'])).status, 'meter');
  assert.equal(review(submission([58, '—', '—', '—', '对齐'])).reason, 'missing');
});

test('换执行者、扩大权限或重复拍同一把尺，都不能改变工位标准', () => {
  for (const card of cards.values()) {
    const before = review(card);
    for (const override of [{ actor: 'car' }, { allowAll: true }, { approved: true }]) {
      assert.deepEqual(review({ ...card, ...override }), before);
    }
    const records = [...card.records];
    const photo = records.find(r => r.kind === 'face');
    if (photo) records.push({ ...photo, id: 'repeat' });
    const after = review({ ...card, records });
    assert.deepEqual(after, { ...before, ids: records.map(r => r.id) });
  }
});

test('40–80 cm 每隔 2 cm 交叉检查横钉边界和基准缺失', () => {
  // Compute the implied relation separately, without the evaluator's branch conditions.
  const signs = new Map([['低', -1], ['齐平', 0], ['高', 1]]);
  for (let meter = 40; meter <= 80; meter += 2) {
    for (let staff = 40; staff <= 80; staff += 2) {
      for (const post of ['—', ...signs.keys()]) {
        for (const base of ['—', '遮挡', '错位', '对齐']) {
          const cells = [meter, staff, '—', post, base];
          const decision = review(submission(cells));
          const context = cells.join(' / ');
          const fits = cm => signs.get(post) === Math.sign(cm - 60);
          const consistent = fits(staff) && (meter === staff || !fits(meter));
          const admissible = base === '对齐' && consistent;
          assert.equal(decision.isolate, base === '错位', context);
          assert.equal(decision.status, !admissible ? 'hold' : meter === staff ? 'meter' : 'staff', context);
          assert.equal(decision.value, admissible ? staff : undefined, context);
        }
      }
    }
  }
});

test('少查旧桩的代价 · 读数恰好一致时，跳过独立旁证会漏掉哪些反例', () => {
  // Compare the discarded shortcut with a full dossier. A fixed second
  // camera angle always repeats the staff here. These are inputs, not odds.
  let cases = 0, differences = 0;
  for (let sensor = 40; sensor <= 80; sensor += 2) {
    for (let staff = 40; staff <= 80; staff += 2) {
      for (const post of ['低', '齐平', '高']) {
        for (const base of ['—', '遮挡', '错位', '对齐']) {
          cases++;
          const full = review(submission([sensor, staff, staff, post, base]));
          const shortcut = base === '对齐' && sensor === staff
            ? { status: 'meter', value: sensor }
            : review(submission([sensor, staff, '—', post, base]));
          if (conclusion(shortcut) === conclusion(full)) continue;
          differences++;
          assert.equal(shortcut.status, 'meter');
          assert.equal(full.reason, 'conflict');
          const beforePost = review(submission([sensor, staff, '—', '—', base]));
          assert.equal(beforePost.reason, 'post');
        }
      }
    }
  }
  assert.deepEqual([cases, differences], [5292, 42]);
});

test('补拍只能补缺，一旦发现移位就不能用另一张对齐照掩盖', () => {
  const { records, ...job } = cards.get('B3');
  const aligned = { ...cards.get('B1').records.at(-1), id: 'base-2' };
  const missing = submission(['—', 58, 58, '低', '对齐']);
  assert.equal(review(missing).reason, 'missing');
  assert.equal(review({ ...job, records: [...records, aligned] }).reason, 'shifted');
  assert.equal(review({ ...job, records: [aligned, ...records] }).reason, 'shifted');
  const blocked = cards.get('B2').records;
  assert.equal(review({ ...job, records: [...blocked, aligned] }).status, 'meter');
  assert.equal(review({ ...job, goal: 'post', records: [] }).reason, 'missing');
});

// Supply one observation at the requested viewpoint. The rover never receives the card.
function flyRoute(task, card, visitBatch = batch) {
  const trace = [];
  for (let kind; (kind = task.next());) {
    assert.ok(!trace.includes(kind), 'repeated without new information: ' + kind);
    trace.push(kind);
    const original = cards.get(card).records.find(r => r.kind === kind);
    const shot = original && { ...original, batch: visitBatch };
    assert.equal(task.receive(kind, shot ?? null), shot ? 'stored' : 'unreadable');
  }
  return { trace, result: task.arrive() };
}

const order = { batch, goal: 'level', mode: 'deliver' };
const approved = { branch: true, enabled: true };

test('交班 · 许可与启用独立，取回等人和按规程交付只改变送审者', () => {
  for (const branch of [false, true]) {
    for (const enabled of [false, true]) {
      const dossiers = [];
      for (const mode of ['return', 'deliver']) {
        const station = createStation();
        station.configure({ branch, enabled });
        const task = station.start({ ...order, mode });
        const { trace, result } = flyRoute(task, 'B1');
        assert.deepEqual(trace, branch ? ['meter', 'face', 'post', 'base'] : ['meter', 'face', 'post']);
        const { records, point } = station.history(batch);
        dossiers.push(records);
        assert.equal(point, mode === 'deliver' && enabled && branch ? 58 : undefined);
        const submitted = mode === 'return' ? task.submit() : result;
        if (mode === 'return') assert.equal(result.status, 'waiting');
        assert.equal(submitted.status, !enabled ? 'paused' : branch ? 'meter' : 'hold');
        if (submitted.status === 'hold') assert.equal(submitted.reason, 'datum');
        assert.equal(station.history(batch).point, enabled && branch ? 58 : undefined);
      }
      assert.deepEqual(...dossiers);
    }
  }
});

test('查到基准前，同一组可见原件应产生相同回执。跨班沿用权限，逐批重查', () => {
  const station = createStation();
  const cardsToTry = ['B1', 'B2', 'B3'];
  const blind = [];
  station.configure({ branch: false, enabled: true });
  for (const card of cardsToTry) {
    const when = batch + '/' + card;
    const task = station.start({ ...order, batch: when });
    blind.push(flyRoute(task, card, when).result);
  }
  assert.equal(blind[0].reason, 'datum');
  assert.deepEqual(blind[0], blind[1]);
  assert.deepEqual(blind[1], blind[2]);
  station.configure(approved);
  for (const [i, card] of cardsToTry.entries()) {
    const when = batch + '/' + card;
    const task = station.start({ ...order, batch: when });
    const { trace, result } = flyRoute(task, card, when);
    assert.deepEqual(trace, ['base']);
    assert.equal(conclusion(result), ['设备 58', '待核基准', '隔离'][i]);
    assert.ok(station.history(when).records.every(r => r.batch === when));
  }
  const fresh = station.start({ ...order, batch: 'day2/R1/14:20' });
  assert.deepEqual(flyRoute(fresh, 'B1', 'day2/R1/14:20').trace, ['meter', 'face', 'post', 'base']);
});

test('补查只取缺项，正面反光可换下游，不能为了写入而重复碰运气', () => {
  const station = createStation();
  station.configure(approved);
  const first = station.start(order);
  for (const piece of cards.get('C1').records) assert.equal(first.inspect(piece), 'stored');
  assert.equal(first.submit().reason, 'post');
  const { result, trace } = flyRoute(first, 'C2');
  assert.deepEqual(trace, ['post']);
  assert.equal(conclusion(result), '水尺 64');
  assert.deepEqual(station.history(batch).records.map(r => r.actor), ['player','player','player','rover']);
  const blocked = station.start({ ...order, batch: 'glare' });
  assert.equal(blocked.receive('meter', { ...cards.get('D2').records[0], batch: 'glare' }), 'stored');
  assert.equal(blocked.receive('face', null), 'unreadable');
  const retry = flyRoute(blocked, 'D2', 'glare');
  assert.deepEqual(retry.trace, ['side', 'post', 'base']);
  assert.equal(retry.result.reason, 'conflict');
  const lost = station.start({ ...order, batch: 'no signal' });
  for (const kind of ['meter', 'face', 'side', 'post', 'base']) {
    assert.equal(lost.next(), kind);
    assert.equal(lost.receive(kind, null), 'unreadable');
  }
  assert.equal(lost.next(), null);
  assert.equal(lost.arrive().reason, 'missing');
});

test('同批改派、跨批迟到和中途撤权都不能让旧回传越界', () => {
  const station = createStation();
  station.configure(approved);
  const prior = station.start(order);
  const current = station.start(order);
  const b1 = cards.get('B1').records;
  assert.equal(prior.next(), null);
  assert.equal(prior.receive(null, null), 'stale');
  assert.equal(prior.receive('meter', b1[0]), 'stale');
  assert.equal(prior.submit().status, 'stale');
  assert.equal(current.arrive().status, 'unfinished');
  for (const piece of b1.slice(0,-1)) assert.equal(current.receive(piece.kind, piece), 'stored');
  assert.equal(current.next(), 'base');
  station.configure({ branch: false, enabled: true });
  station.configure(approved);
  assert.equal(current.receive('base', b1.at(-1)), 'stale');
  assert.equal(current.arrive().reason, 'datum');
  const resumed = station.start(order);
  station.configure({ branch: true, enabled: false });
  assert.equal(flyRoute(resumed, 'B1').result.status, 'paused');
  assert.equal(station.history(batch).point, undefined);
  const later = station.start({ ...order, batch: 'later' });
  assert.equal(resumed.arrive().status, 'stale');
  assert.equal(later.receive('meter', b1[0]), 'invalid');
  assert.deepEqual(station.history('later').records, []);
});

test('横钉委托只查旧桩。随后本人补齐材料，不改变巡检车的许可', () => {
  const station = createStation();
  station.configure({ enabled: true, branch: false });
  const range = station.start({ ...order, goal: 'post' });
  const { result, trace } = flyRoute(range, 'B1');
  assert.deepEqual(trace, ['post']);
  assert.equal(result.value, 'below');
  assert.equal(station.history(batch).point, undefined);
  const level = station.start(order);
  assert.deepEqual(flyRoute(level, 'B1').trace, ['meter', 'face']);
  const photo = cards.get('B1').records.at(-1);
  assert.equal(level.receive('base', photo), 'stale');
  assert.equal(level.arrive().reason, 'datum');
  assert.equal(level.inspect(photo), 'stored');
  assert.equal(level.submit().value, 58);
  const another = station.start({ ...order, batch: 'another' });
  assert.equal(flyRoute(another, 'B1', 'another').result.reason, 'datum');
});

test('人先带回支路照，车只补维护路上缺的原件。回看副本不能改掉原档', () => {
  const station = createStation();
  station.configure({ branch: false, enabled: true });
  const job = station.start(order);
  const base = cards.get('B1').records.at(-1);
  assert.equal(job.inspect(base), 'stored');
  const { trace, result } = flyRoute(job, 'B1');
  assert.deepEqual(trace, ['meter', 'face', 'post']);
  assert.equal(result.value, 58);
  const copy = station.history(batch);
  copy.records[0].value = 'shifted';
  copy.events[0].ids.length = 0;
  copy.events.length = 0;
  const retained = station.history(batch);
  assert.equal(retained.records[0].value, 'aligned');
  assert.deepEqual(retained.events[0].ids, result.ids);
  assert.equal(retained.point, 58);
});

test('晚到的错位证据只撤本批数值，原件、范围回答和别批记录保留', () => {
  const station = createStation();
  station.configure(approved);
  const earlier = station.start({ ...order, batch: 'earlier' });
  flyRoute(earlier, 'C2', 'earlier');
  const other = station.history('earlier');
  const job = station.start(order);
  const { result } = flyRoute(job, 'B1');
  assert.equal(job.arrive().value, 58);
  result.ids.length = 0;
  const before = station.history(batch);
  assert.equal(before.events.length, 1);
  assert.equal(before.events[0].ids.length, 4);
  assert.equal(before.point, 58);
  const range = station.start({ ...order, goal: 'post' });
  assert.equal(range.arrive().value, 'below');
  const late = { ...cards.get('B3').records.at(-1), id: 'late' };
  assert.equal(range.inspect(late), 'stored');
  assert.equal(range.inspect(late), 'duplicate');
  late.value = 'aligned';
  assert.equal(range.arrive().isolate, true);
  const after = station.history(batch);
  assert.equal(after.point, undefined);
  assert.deepEqual(after.events[0], before.events[0]);
  assert.equal(after.events[1].value, 'below');
  assert.deepEqual(after.events.slice(2), [
    { type: 'withdrawn', retracts: 0, reason: 'shifted', evidence: 'late' },
  ]);
  assert.equal(after.records.at(-1).value, 'shifted');
  assert.deepEqual(station.history('earlier'), other);
});

// Exercise the frozen control's actual accept(), not a second implementation of its rules.
// Stub only the browser hooks needed at load time and when a decision changes the view.
function control() {
  const source = read('prototypes/field-station/game.js');
  return runInNewContext(source + `
    (index, samples, action) => {
      start(index);
      if (samples.includes('meter')) meter();
      if (samples.includes('face')) photo('face');
      if (samples.includes('side')) photo('side');
      if (samples.includes('post')) post();
      accept(action);
      return s.choice;
    }`, {
    document: { getElementById: () => ({ getContext: () => null }) },
    window: { addEventListener() {} }, cancelAnimationFrame() {}, draw() {}, tell() {},
  });
}

test('旧工位 · 固定采集路线在四种现场均可写入，旧桩无法区分同侧冲突', () => {
  const decide = control();
  const pair = ['meter', 'face'];
  for (const [index, choice] of ['manual', 'sensor', 'manual', 'manual'].entries()) {
    assert.equal(decide(index, [...pair, 'side'], choice), choice);
    assert.equal(decide(index, [...pair, 'side', 'post'], choice), choice);
    assert.equal(decide(index, [...pair, 'post'], choice), index === 2 ? '' : choice);
    assert.equal(decide(index, pair, 'sensor'), index === 1 ? 'sensor' : '');
    assert.equal(decide(index, ['face', 'side'], choice), '');
    assert.equal(decide(index, ['meter'], choice), '');
    assert.equal(decide(index, pair, 'hold'), 'hold');
  }
});

const survey = state => expedition({createScout, trial},state);
function travel(g, until = () => !g.active && !g.route.me.length) {
  for(let i=0;i<1500&&!until();i++)g.tick(.09);
  assert.ok(until(),'路线没有收敛');
}
function teachAtStake(g) {
  g.walk(places.stake);g.send('stake');travel(g);
  assert.ok(g.teach());
}
test('分头行动 · 人能在轻试与承重之间传信，车独立过河，坡后照片来自车',()=>{
  const run=send=>{
    const g=survey();
    assert.equal(g.send('north'),false);
    g.send('hill');g.walk(places.shed);
    travel(g,()=>g.probing&&!g.route.me.length);
    assert.ok(g.study());
    if(send)assert.ok(g.transmit());
    g.walk(places.vane);travel(g);
    assert.ok(g.near('me','vane')&&g.near('car','hill'));
    assert.equal(g.state.facts.photo,'car');
    return g;
  };
  const early=run(true),alone=run(false);
  assert.equal(early.state.failures,1);
  assert.equal(alone.state.failures,2);
  assert.ok(!early.state.events.some(row=>row.site==='长苔石板'));
  assert.ok(alone.state.events.some(row=>row.site==='长苔石板'&&!row.passed));
  assert.ok(alone.transmit());
  assert.equal(alone.state.failures,2);
  assert.equal(early.transmit(),false);
});
test('旧桩示范加试车单 · 没有误压，停在河中撤回，恢复时不越权续走',()=>{
  const g=survey();
  assert.equal(g.teach(),false);teachAtStake(g);
  g.walk(places.shed);travel(g);g.study();g.transmit();
  g.send('hill');travel(g,()=>water(g.state.who.car));
  assert.equal(g.state.failures,0);
  assert.deepEqual(g.state.checked,[61]);
  const copy=survey(structuredClone(g.state));
  assert.ok(!water(copy.state.who.car));assert.equal(copy.active,null);
  assert.equal(copy.title(),g.title());
  g.cancel();travel(g);
  assert.ok(!water(g.state.who.car));assert.equal(g.state.facts.photo,undefined);
  assert.ok(g.send('hill'));travel(g);
  assert.equal(g.state.failures,0);
});
test('轻试时换任务不虚构通行记录，徒步也能拍照',()=>{
  const g=survey();
  g.send('hill');travel(g,()=>g.probing);
  assert.ok(!g.send('shed'));g.cancel();
  g.walk(places.hill);travel(g);
  assert.equal(g.state.events.length,0);
  assert.equal(g.state.facts.photo,'me');
  assert.equal(g.mark('north'),true);
  assert.equal(g.state.pin,'north');
  assert.equal(g.state.visits.hill,'me');
});
test('自由寻路 · 离路发现、仅供人用的渡绳、风标和旧桥确实改变了行程',()=>{
  const g=survey();
  assert.equal(g.walk([54,1]),false);
  assert.ok(!g.known('kite'));
  g.walk(places.vane);travel(g);assert.equal(g.align('西'),false);
  g.walk(places.north);const detour=g.route.me.length;
  g.walk(places.kite);travel(g);assert.ok(g.state.facts.rope);
  g.walk(places.vane);travel(g);g.walk(places.north);
  assert.ok(g.route.me.length<detour);
  assert.ok(g.route.me.some(p=>water(p)&&p[1]===19));
  const other=survey();other.send('hill');other.walk(places.vane);travel(other);
  assert.equal(other.align('东'),false);assert.ok(other.align('西'));
  other.walk(places.north);
  assert.ok(other.route.me.length<detour);
  assert.ok(other.route.me.some(p=>water(p)&&p[1]===28));
  assert.ok(!fieldPath(places.home,places.hill));
});
test('无地名探点 · 镜架和车必须分别到位，信号只能由实际回传解锁',()=>{
  const g=survey();
  assert.ok(!g.scoutPoint([54,1]));assert.ok(!g.known('prism'));
  assert.ok(g.scoutPoint(places.prism));g.walk(places.hill);travel(g);
  assert.ok(g.known('prism'));assert.ok(g.state.facts.lens);
  g.walk(places.north);travel(g);
  assert.ok(!g.tune(0));assert.equal(g.state.signal,null);
  assert.ok(!g.send('relay'));assert.ok(g.send('south'));
  travel(g,()=>g.near('car','south'));assert.ok(!g.tune(0));
  travel(g);assert.ok(!g.tune(0));
  for(let i=0;i<8&&!g.state.facts.signal;i++)g.tune(1);
  assert.ok(g.state.facts.signal);assert.equal(g.state.signal,4);
  assert.ok(g.send('relay'));travel(g);assert.equal(g.state.facts.done,'car');
  assert.equal(survey(structuredClone(g.state)).state.facts.done,'car');
});

const outing = (seed,day=1) => expedition({createScout,trial},null,makeDay(seed,day));
function advanceScene(g,done){
  for(let i=0;i<2400&&!done();i++)g.tick(.05);
  assert.ok(done(),'没有到达预期的现场');
}
test('松林来信 · 选路避开同伴，公开线索能改变下一步',()=>{
  const chart={here:'bend',visited:['bend'],verified:[],hints:{}};
  assert.equal(chooseTrail({...chart,friend:'mill'}).next,'ford');
  assert.equal(chooseTrail({...chart,friend:'ford'}).next,'mill');
  assert.equal(chooseTrail({...chart,hints:{east:'一道金光'}}).next,'ford');
});
test('松林来信 · 远处的反光不能直接入册，途中叫停后保留现场',()=>{
  const g=grove(103);
  assert.equal(g.order('dock'),false);
  g.order('search');
  advanceScene(g,()=>!!g.s.car.to?.verify);
  assert.equal(g.s.photos.length,0);
  g.order('stay');
  const resumed=grove(0,structuredClone(g.s));
  for(let i=0;i<150;i++)resumed.tick(.05);
  assert.deepEqual(resumed.s.car,g.s.car);
  assert.equal(resumed.s.photos.length,0);
  resumed.order('search');
  advanceScene(resumed,()=>resumed.docked());
  assert.ok(resumed.s.photos.some(p=>resumed.image(p.id)==='dome'));
});
test('松林来信 · 六种布局都能分头完成，归档有来源，人车和供电缺一不可',()=>{
  const layouts=new Set();
  for(let i=0;i<60;i++){
    const g=grove(i*1587353);
    layouts.add(JSON.stringify(g.s.rooms));
    g.travel('mill');g.order('search');
    advanceScene(g,()=>g.docked());
    assert.equal(g.s.me.room,'mill');
    assert.equal(g.finish(false),false);
    g.use();advanceScene(g,()=>g.s.power);
    const dest=g.site('dome');
    assert.ok(g.travel(dest));advanceScene(g,()=>!g.s.me.to);
    g.use();advanceScene(g,()=>!g.s.me.to);
    assert.equal(g.finish(true),false);
    g.order('follow');assert.equal(g.finish(false),false);
    g.order('dock');
    assert.ok(g.finish(false));
    assert.equal(g.finish(false),false);
    assert.equal(new Set(g.s.verified).size,g.s.photos.length);
    assert.ok(g.s.photos.every(p=>g.s.logs.some(e=>e.photo===p.id&&e.who==='车')));
  }
  assert.equal(layouts.size,6);
});
test('近看才能排除误报，同一条观察不重复入簿',()=>{
  const d=makeDay(710);
  const [id,echo]=Object.entries(d.truth).find(([,r])=>!r.real);
  const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  sense(d,d.sectors[id].p,'me',dist);
  assert.equal(d.sectors[id].sign.kind,echo.kind);
  assert.ok(!d.sectors[id].find);
  sense(d,echo.pos,'car',dist);sense(d,echo.pos,'me',dist);
  assert.equal(d.misses,1);
  assert.equal(count(d),0);
  assert.equal(d.sectors[id].find.actor,'car');
});
test('公开迹象会改变选点，避开人正去的地方和越界的线索',()=>{
  const chart=[{p:[1,1]},{p:[60,1]}];
  const args={pos:[0,1],goal:'sky',bank:null,season:1,
    dist:(a,b)=>Math.abs(a[0]-b[0]),right:([x])=>x>50};
  assert.equal(rank(chart,args).id,0);
  chart[1].sign={kind:'sky',pos:[61,1]};
  assert.equal(rank(chart,args).id,1);
  assert.equal(rank(chart,{...args,bank:false}).id,0);
  assert.equal(rank(chart,{...args,friend:[60,1]}).id,0);
});
test('只走本岸，自由巡察能返回原位，主动召回和停车都生效',()=>{
  const g=outing(2);
  g.scoutPoint([32,43]);travel(g);
  assert.ok(g.release('',true));travel(g);
  assert.ok(g.state.valley.plans.every(p=>p.id<5));
  assert.equal(g.state.events.length,0);
  assert.deepEqual(g.state.who.car,[32,43]);
  assert.ok(g.release('',false));g.tick(.09);
  assert.ok(g.returnToStart());travel(g);
  assert.deepEqual(g.state.who.car,[32,43]);
  assert.ok(g.release('',false));g.cancel();g.tick(.09);
  assert.equal(g.auto,null);assert.equal(g.active,null);
});
test('人到场才能扫一岸，回传的信号不等于实测，重载后不能再扫',()=>{
  const g=outing(7,1);
  assert.ok(!g.scan('well',true));
  g.walk(places.stake);travel(g);
  const n=g.count('well');
  assert.ok(g.scan('well',true));
  assert.equal(g.count('well'),n);
  assert.equal(g.state.valley.sectors.slice(5).filter(c=>c.sign?.kind==='well').length,2);
  assert.ok(!survey(structuredClone(g.state)).scan('well',false));
  assert.ok(g.release('well',false));travel(g);
  assert.equal(g.count('well'),2);
});
test('三个天气下按主题自主核查、返航，设备由人启用且一日只能一次',()=>{
  for(const day of [1,2,3])for(const goal of ['bird','well','sky']){
    const g=outing(1771*day,day),d=g.state.valley;
    assert.ok(g.release(goal,false));travel(g);
    assert.equal(g.count(goal),2);
    assert.deepEqual(g.state.who.car,[20,44]);
    assert.equal(d.project,null);
    assert.equal(g.tomorrow(),null);
    const answer=d.answers[goal];
    assert.ok(d.choices[goal].includes(answer));
    assert.ok(!g.resolve(goal,answer));
    g.walk(places[g.topics[goal].home]);travel(g);
    assert.ok(!g.resolve(goal,'?'));
    assert.ok(g.resolve(goal,answer));assert.ok(!g.resolve(goal,answer));
    const next=survey(g.tomorrow()),v=next.state.valley;
    assert.equal(v.day,day+1);assert.equal(v.prior,goal);
    assert.equal(v.album[0].project,goal);assert.notEqual(v.seed,d.seed);
    assert.equal(count(v),0);
    assert.equal(!!next.state.facts.bridge,goal==='well');
    if(goal==='sky')assert.equal(v.sectors.filter(c=>c.sign).length,8);
    if(goal==='bird')assert.ok(v.sectors.filter(c=>c.sign).length>=3);
  }
});
function runWalk(game, seconds) {
  for (let i = 0; i < seconds * 40; i++) {
    game.tick(.025);
    const { me, car } = game.s;
    assert.ok(free(me.x, me.z));
    assert.ok(free(car.x, car.z, .35));
  }
}

test('水弯沿同一地面投影、绕行和折返，始终可走回檐下', () => {
  const game = createWalk();
  for (const site of objects) {
    const cam = { x: -4, z: 2 };
    const { x, y } = project(site, cam);
    assert.ok(dist(unproject(x, y, cam), site) < 1e-8);
    game.walk(site);
    runWalk(game, 12);
    assert.equal(game.nearby()?.id, site.id);
    game.walk(dock);
    runWalk(game, 12);
    assert.ok(dist(game.s.me, dock) < .2);
  }
});

test('伙伴在感知范围外没有答案，人的行进方向会改变它的首个发现', () => {
  const first = [];
  for (const site of [objects[0], objects[3]]) {
    const game = createWalk();
    game.walk(site);
    game.order('search');
    runWalk(game, 1);
    assert.equal(game.s.log.length, 0);
    assert.equal(game.s.plan, '沿岸探路');
    runWalk(game, 10);
    first.push([...game.s.checked][0]);
    game.order('stay');
    const before = { ...game.s.car };
    runWalk(game, 3);
    assert.equal(dist(before, game.s.car), 0);
    game.order('follow');
    runWalk(game, 8);
    assert.ok(dist(game.s.car, game.s.me) < 2);
  }
  assert.deepEqual(first, ['tape', 'glass']);
});

test('已读的桩不重复回报，车在断口待命，只有会合并听取信号后才能选择', () => {
  const game = createWalk();
  game.walk(objects[0]);
  game.order('search');
  runWalk(game, 6);
  game.inspect();
  runWalk(game, 32);
  assert.equal(game.s.checked.has('post'), false);
  assert.equal(game.s.checked.has('relay'), true);
  assert.ok(game.supporting());
  assert.equal(game.s.sent, false);
  game.walk(objects[1]);
  runWalk(game, 5);
  game.inspect();
  assert.equal(game.s.sent, false);
  game.inspect(false);
  assert.equal(game.s.sent, 'silent');
  game.inspect(true);
  assert.equal(game.s.sent, 'silent');
});

test('人先到断口，后到的车能避开水岸并接通线路', () => {
  const game = createWalk();
  game.walk(objects[1]);
  runWalk(game, 12);
  game.inspect();
  runWalk(game, 6);
  assert.ok(game.supporting());
  assert.ok(dist(game.s.car, game.s.me) > 1);
  game.inspect();
  game.inspect(true);
  assert.equal(game.s.sent, 'reply');
});

test('独立场景的身份底图仍从首页原画直接取样', () => {
  const calls = [], hero = {};
  const ctx = { save(){}, restore(){}, translate(){}, clip(){}, drawImage(...args){ calls.push(args); } };
  const source = read('prototypes/field-station/bend-figure.mjs').replaceAll('export ', '');
  const person = runInNewContext(source + '\nstanding(hero)', {
    hero, Path2D: class {}, document: { createElement: () => ({ getContext: () => ctx }) },
  });
  assert.equal(typeof standing, 'function');
  assert.deepEqual([person.width, person.height], [84, 181]);
  assert.equal(calls.length, 1);
  assert.equal(calls[0][0], hero);
});

test('按住方向键顶住站房时，没有实移就没有脚步或多余足迹', () => {
  const game = createWalk();
  game.order('stay');
  for (let i = 0; i < 50; i++) game.tick(.025, 1, 0);
  const { me, car } = game.s;
  const before = [me.contacts, me.distance];
  assert.equal(me.speed, 0);
  for (let i = 0; i < 60; i++) game.tick(.025, 1, 0);
  assert.deepEqual([me.contacts, me.distance], before);
  game.tick(.025, -1, 0);
  assert.ok(me.speed > 0 && me.speed < 1.9);
  game.tick(.025);
  assert.equal(me.speed, 0);
  assert.equal(car.contacts, 0);
});

test('同一路线轻走可保留旧桩边的虫声，普通脚步惊散虫群，安静后恢复', () => {
  for (const soft of [true, false]) {
    const game = createWalk();
    game.order('stay');
    game.walk(objects[0], soft);
    const { ground, me } = game.s;
    const patch = ground.reeds[2];
    const pair = ground.bugs.filter(b => b.home === patch);
    assert.equal(pair.length, 2);
    const phases = new Set();
    let water = false;
    for (let i = 0; i < 780 && me.path.length; i++) {
      game.tick(.025);
      phases.add(pair[0].phase);
      if (ground.marks.some(m => m.wet)) water = true;
    }
    assert.equal(game.nearby().id, 'post');
    assert.equal(water, true);
    assert.ok(soft ? patch.alarm === 0 : patch.alarm > .8);
    assert.equal(phases.has('escape'), !soft);
    assert.ok(phases.has('dart'));
    assert.notEqual(pair[0].until, pair[1].until);
    assert.equal(ground.reeds[4].alarm, 0);
    let perched = false;
    for (let i = 0; i < 560; i++) {
      game.tick(.025);
      const b = pair[0];
      if (b.phase === 'rest' && dist(b, b.perch) < .02 && Math.abs(b.h - b.perch.h) < .02) perched = true;
    }
    assert.ok(perched);
    assert.ok(patch.alarm < .01);
    assert.ok(ground.marks.every(m => !m.wet));
  }
});

test('车独自渐进起步，轮迹成对、扰动近岸，停车后草先恢复、痕迹再消退', () => {
  const game = createWalk();
  const { ground, me, car } = game.s;
  game.order('search');
  game.tick(.025);
  assert.ok(car.motor > 0 && car.speed === 0);
  assert.ok(car.roll[0] === -car.roll[1]);
  runWalk(game, .6);
  const [l, r] = ground.marks;
  assert.ok(l.wheel && r.wheel && Math.abs(dist(l, r) - .62) < .001);
  assert.ok(ground.pressure(l.x, l.z, game.s.time) > 0);
  for (let i = 0; i < 440 && !game.s.checked.has('tape'); i++) game.tick(.025);
  assert.ok(ground.reeds[0].alarm > .9);
  assert.ok(ground.bugs.some(b => b.home === ground.reeds[0] && b.phase === 'escape'));
  assert.equal(me.distance, 0);
  game.order('stay');
  const n = car.contacts;
  runWalk(game, 14);
  assert.equal(car.contacts, n);
  assert.equal(ground.pressure(l.x, l.z, game.s.time), 0);
  assert.ok(ground.marks.length > 0);
  runWalk(game, 20);
  assert.equal(ground.marks.length, 0);
});

test('差速车按实际路程滚动，转向有速度上限，停车立即锁住两侧轮胎', () => {
  const game = createWalk();
  const { car } = game.s;
  game.order('search');
  let pivot = false, straight = false;
  for (let i = 0; i < 750; i++) {
    const { x, z, yaw } = car;
    const [l, r] = car.roll;
    game.tick(.025);
    const dl = (car.roll[0] - l) * .174, dr = (car.roll[1] - r) * .174;
    const step = dist({ x, z }, car);
    assert.ok(Math.abs((dl + dr) / 2 - step) < 1e-8);
    assert.ok(Math.abs((dl - dr) / .62 - (car.yaw - yaw)) < 1e-8);
    assert.ok(Math.abs(car.yaw - yaw) <= 3.65 * .025 + 1e-8);
    if (step > 0) {
      assert.ok(Math.abs(car.x - x - step * Math.cos(car.yaw)) < 1e-8);
      assert.ok(Math.abs(car.z - z - step * Math.sin(car.yaw)) < 1e-8);
      if (dl > 0 && dr > 0) straight = true;
    } else if (dl * dr < 0) pivot = true;
  }
  assert.ok(pivot && straight);
  game.order('follow');
  runWalk(game, .25);
  assert.ok(car.motor > 0);
  game.order('stay');
  const stopped = [car.yaw, ...car.roll, car.x, car.z];
  runWalk(game, 2);
  assert.equal(car.motor, 0);
  assert.deepEqual([car.yaw, ...car.roll, car.x, car.z], stopped);
});

test('负重步伐锁定支撑脚，触地时同步鞋印，停步后箱体摆动衰减', () => {
  for (const soft of [true,false]) {
    const game=createWalk();
    game.order('stay');
    const {me,ground}=game.s,q=me.gait;
    let lift=0,swing=0;
    for(let i=0;i<106;i++){
      const support=q.feet[q.stance], {x,z}=support;
      const count=me.contacts;
      game.tick(.025,-1,0,soft);
      assert.deepEqual([support.x,support.z],[x,z]);
      assert.ok(q.feet.some(f=>f.h===0));
      if(me.contacts>count){
        assert.notEqual(q.feet[q.stance],support);
        assert.ok(dist(ground.marks.at(-1),q.feet[q.stance])<1e-6);
      }
      swing=Math.max(swing,Math.abs(q.swing));
      lift=Math.max(lift,...q.feet.map(f=>f.h));
    }
    assert.ok(me.contacts>=3 && swing>.01);
    assert.ok(soft?lift<.05:lift>.06);
    const {x,z,contacts}=me;
    runWalk(game,1.5);
    assert.deepEqual([me.x,me.z,me.contacts],[x,z,contacts]);
    assert.ok(q.feet.every(f=>Math.abs(f.h)<1e-6 && f.pitch===0));
    assert.ok(Math.abs(q.swing)<.001);
  }
});

test('行进中折返不瞬间翻面，刹车时车轮锁定且悬架回稳', () => {
  const game=createWalk();
  const {me,car}=game.s;
  game.order('search');
  for(let i=0;i<52;i++)game.tick(.025,-1,0);
  assert.ok(car.speed>0);
  game.order('stay');
  const wheel=[...car.roll];
  let pitch=0;
  const turns=new Set();
  let leads=false;
  for(let i=0;i<32;i++){
    const prev=costumePose(me.gait);
    game.tick(.025,1,0);
    const pose=costumePose(me.gait);
    turns.add(pose.body);
    leads ||= pose.head!==pose.body;
    assert.ok([0,1,7].includes((pose.body-prev.body+8)%8));
    assert.ok(Math.abs(pose.grip-prev.grip)<10);
    pitch=Math.max(pitch,Math.abs(car.tilt));
  }
  assert.deepEqual([...turns],[2,3,4,5,6]);
  assert.ok(leads);
  assert.ok(pitch>.003 && pitch<.08);
  runWalk(game,1);
  assert.ok(Math.abs(car.tilt)<.0001);
  assert.deepEqual(car.roll,wheel);
});
test('一只轮胎上坡时另三轮保持原高度，车体有滞后，回平后弹簧收稳',()=>{
  for(let i=0;i<4;i++){
    const car={x:0,z:0,yaw:0};
    const ride=suspension(car,.025,()=>0);
    const corner=ride.wheels[i];
    const bump=(x,z)=>Math.hypot(x-corner.x,z-corner.z)<.11?.045:0;
    suspension(car,.025,bump);
    assert.ok(corner.compression>.03 && corner.travel>0 && corner.travel<.045);
    assert.ok(ride.wheels.every(w=>w===corner||w.ground===0&&w.travel===0));
    assert.ok(ride.pitch*corner.u>0 && ride.bank*corner.v>0);
    for(let k=0;k<80;k++)suspension(car,.025,()=>0);
    assert.ok(ride.wheels.every(w=>Math.abs(w.compression)<.00001));
  }
});

test('实走路线包含硬地、草、土路和积水，车轮位置跟随转向，停车仍贴地',()=>{
  const game=createWalk(),{car}=game.s;
  game.order('search');
  const terrain=new Set();
  let range=0;
  for(let i=0;i<1100;i++){
    game.tick(.025);
    const wheels=car.ride.wheels;
    for(const w of wheels){
      terrain.add(submerged(w.x,w.z)?'pool':w.x>3?'bay':verge(w.x,w.z)<0?'path':'grass');
      assert.ok(Math.abs(dist(car,w)-Math.hypot(w.u,w.v))<1e-8);
      assert.ok(Math.abs(w.compression)<.09);
    }
    const heights=wheels.map(w=>w.ground);
    range=Math.max(range,Math.max(...heights)-Math.min(...heights));
  }
  assert.equal(terrain.size,4);
  assert.ok(range>.04);
  assert.equal(terrainHeight(7,11),0);
  assert.ok(terrainHeight(-2.1,10.4)<-.04);
  game.order('stay');
  const ground=car.ride.wheels.map(w=>w.ground);
  runWalk(game,2);
  assert.deepEqual(car.ride.wheels.map(w=>w.ground),ground);
  assert.ok(car.ride.wheels.every(w=>Math.abs(w.velocity)<1e-5));
});

test('连续折返时髋踝不超出腿长，视线先于胸腰转动，停下后不再摆肩',()=>{
  for(const period of [2,4,9,17,34,54]){
    const game=createWalk(),{me}=game.s;
    for(let i=0;i<190;i++){
      game.tick(.025,Math.floor(i/period)%2?1:-1,0);
      const q=me.gait;
      if(i===period){
        assert.ok(q.gaze<q.chest && q.chest<q.yaw);
      }
      for(const l of skeleton(me).legs)assert.ok(l.span<=81.00001);
      assert.ok(q.feet.some(f=>f.h===0));
      if(q.phase===0)assert.ok(dist(...q.feet)>.08);
    }
    runWalk(game,1.5);
    for(const n of ['transfer','twist','shoulder','swing'])assert.ok(Math.abs(me.gait[n])<.001);
  }
});
