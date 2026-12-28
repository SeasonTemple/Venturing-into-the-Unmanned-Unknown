/**
 * A small, deterministic apprentice for the meadow. The caller owns the terrain
 * and the axle test. Names, coordinates and destinations never enter a rule.
 * The book and any page/scene transitions live outside this module.
 */
const checks = Object.freeze([
  { bit: 1, name: '路面没有积水', key: 'pool', max: 0 },
  { bit: 2, name: '试脚下沉不超过 3 厘米', key: 'sink', max: 3 },
  { bit: 4, name: '试轮打滑不超过 2 厘米', key: 'slip', max: 2 },
].map(Object.freeze));

// Observations from a station test strip. They are genuine limits on what the
// apprentice may conclude. With only these two strips both vision and support fit.
const yard = Object.freeze([
  Object.freeze({ site: '站前硬路', pool: 0, sink: 1, slip: 0, passed: true }),
  Object.freeze({ site: '站前泥坑', pool: 1, sink: 7, slip: 1, passed: false }),
]);

function validate(sample, tools) {
  if (!sample || typeof sample.site !== 'string' || !sample.site.trim() ||
      ![0, 1].includes(sample.pool)) throw new TypeError('缺少地点或积水观察');
  if (tools && [sample.sink, sample.slip].some(n => !Number.isFinite(n) || n < 0)) {
    throw new TypeError('缺少独立的试脚或试轮读数');
  }
}

// Unknown measurements cannot be silently turned into a successful prediction.
function predict(rule, sample) {
  if (!Number.isInteger(rule) || rule < 1 || rule > 7) throw new RangeError('未知走法');
  let known = true;
  for (const { bit, key, max } of checks) {
    if (!(rule & bit)) continue;
    if (!Number.isFinite(sample[key]) || sample[key] < 0) known = false;
    else if (sample[key] > max) return false;
  }
  return known ? true : null;
}

export function describe(rule) {
  return checks.filter(check => rule & check.bit).map(check => check.name).join('，且');
}

function inspect(rule, records) {
  return records.filter(row => predict(rule, row) !== row.passed).map(row => row.site);
}

// Try the simplest combinations first. A new idea must fix the current
// discrepancy AND survive every previous test, including rejected ground.
function revise(current, records) {
  const previous = inspect(current, records);
  const tried = [];
  if (!previous.length) return { rule: current, status: 'unchanged', tried };
  for (const rule of [1, 2, 4, 3, 5, 6, 7]) {
    if (rule === current) continue;
    const failures = inspect(rule, records);
    tried.push({ rule, failures });
    if (!failures.length) return { rule, status: 'changed', tried };
  }
  return { rule: current, status: 'uncertain', tried };
}

export function createScout() {
  const tools = { record: false, test: false, improve: false };
  const records = [...yard], history = [], changes = [];
  let rule = 1;
  let uncertain = false;

  function state() {
    return structuredClone({ tools, rule, title: describe(rule), uncertain, history, records, changes });
  }

  function reconsider() {
    if (!tools.improve || !tools.test || !tools.record) return;
    const result = revise(rule, records);
    if (result.status === 'unchanged') return;
    changes.push({
      from: rule, before: describe(rule), ...result, after: describe(result.rule),
      count: records.length, at: records.at(-1).site,
    });
    uncertain = result.status === 'uncertain';
    rule = result.rule;
  }

  // Installing a method cannot fabricate a measurement or open a road.
  function use(method) {
    if (!Object.hasOwn(tools, method)) throw new RangeError('未知方法');
    if (tools[method]) return;
    tools[method] = true;
    reconsider();
  }

  function guess(sample) {
    validate(sample, tools.test);
    return uncertain ? null : predict(rule, sample);
  }

  function observe(sample, passed) {
    const thought = guess(sample);
    if (typeof passed !== 'boolean') throw new TypeError('缺少承重结果');
    const row = { site: sample.site, pool: sample.pool, thought, passed, rule };
    if (tools.test) Object.assign(row, { sink: sample.sink, slip: sample.slip });
    const recorded = tools.record && tools.test;
    history.push({ ...row, recorded });
    if (recorded) {
      records.push(Object.freeze(row));
      reconsider();
    }
    return { thought, passed, recorded, rule, uncertain };
  }

  // A documented counterexample can be sent by the person at the stake.
  // It joins regression records but never becomes a trip the rover made.
  function retain(sample, passed) {
    validate(sample, true);
    if (typeof passed !== 'boolean') throw new TypeError('缺少老记录的承重结果');
    if (!tools.record || !tools.test) return false;
    const {site, pool, sink, slip} = sample;
    if (records.some(r => r.source === 'guide' && r.site === site &&
      r.pool === pool && r.sink === sink && r.slip === slip && r.passed === passed)) return false;
    records.push(Object.freeze({source:'guide',site,pool,sink,slip,passed}));
    reconsider();
    return true;
  }

  // The free view from a distance is limited to the camera and route length.
  // Pressure and slip can only be obtained by visiting the candidate.
  function sight({ site, pool }) {
    validate({ site, pool }, false);
    return uncertain ? null : predict(rule, { pool });
  }

  function approach(options) {
    if (!Array.isArray(options)) throw new TypeError('缺少候选路段');
    if (uncertain) return null;
    const ranked = options.map(({site, pool, distance}) => {
      if (!Number.isFinite(distance) || distance < 0) throw new TypeError('缺少路程');
      return { site, distance, thought: sight({site, pool}) };
    }).sort((a,b) => a.distance - b.distance);
    const known = ranked.find(o => o.thought === true);
    if (known) return {site:known.site, mode:'go'};
    if (!tools.test) return null;
    const next = ranked.find(o => o.thought === null);
    if (next) return {site:next.site, mode:'test'};
    // An observation against the current rule can be useful if *every*
    // visible route is rejected. The independent load test is still required.
    return ranked.length ? {site:ranked[0].site,mode:'explore'} : null;
  }

  return Object.freeze({ state, use, sight, approach, guess, observe, retain });
}

// A pull-driven trial. The caller can stop at either yield. The world owns
// both instruments and reports the actual load outcome independently.
export function* trial(scout, plan, camera, world) {
  if (!Object.hasOwn({lead:1,go:1,test:1,explore:1}, plan?.mode) ||
      plan.site !== camera.site) throw new TypeError('地点或领路方式不符');
  const {site, pool} = camera;
  const first = scout.sight({site,pool});
  yield {event:'approach', site, thought:first};
  const sample = {site,pool};
  const probing = scout.state().tools.test;
  if (probing) {
    const reading = world.probe(site);
    if (!reading || [reading.sink,reading.slip].some(n => !Number.isFinite(n) || n < 0)) {
      return {event:'stop',site,reason:'missing'};
    }
    sample.sink = reading.sink;
    sample.slip = reading.slip;
  }
  if (probing) {
    yield {event:'probe',site,sink:sample.sink,slip:sample.slip,thought:scout.guess(sample)};
  }
  // An old case can arrive after probing. Check the latest rule before loading.
  const thought = scout.guess(sample);
  if (plan.mode !== 'lead' && thought === null) return {event:'stop',site,reason:'uncertain'};
  if (thought === false && plan.mode !== 'lead' && plan.mode !== 'explore') {
    return {event:'detour',site,thought};
  }
  const passed = world.weigh(site);
  if (typeof passed !== 'boolean') return {event:'stop',site,reason:'missing'};
  const decision = scout.observe(sample, passed);
  return {event:'contact',site,...decision};
}
