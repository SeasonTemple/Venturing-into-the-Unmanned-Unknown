// Run with node --test scripts/field-station.test.mjs. No browser or site dependencies.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { review } from '../prototypes/field-station/admission.mjs';
import { createStation } from '../prototypes/field-station/handoff.mjs';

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
