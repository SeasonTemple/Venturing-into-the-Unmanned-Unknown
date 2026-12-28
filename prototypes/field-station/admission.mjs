// Executable proposal for a single post-rain R1 batch. The 3D control still uses game.js.
// The caller resolves originals before submission. Never pass scene truth or route permissions.
const sources = new Map([
  ['meter', 'R1/float'],
  ['face', 'R1/staff'],
  ['side', 'R1/staff'],
  ['post', 'R1/post'],
  ['base', 'R1/pier'],
]);

function valid(record, batch) {
  if (!record || typeof record.id !== 'string' || !record.id.trim() || record.batch !== batch)
    return false;
  const { kind, source, value } = record;
  if (!sources.has(kind) || sources.get(kind) !== source) return false;
  if (kind === 'base') return ['aligned', 'hidden', 'shifted'].includes(value);
  if (kind === 'post') return ['above', 'level', 'below'].includes(value);
  return Number.isFinite(value);
}

const relation = (cm) => (cm > 60 ? 'above' : cm < 60 ? 'below' : 'level');

export function review(submission) {
  const { batch, goal, records } = submission ?? {};
  if (
    typeof batch !== 'string' ||
    !batch.trim() ||
    !['level', 'post'].includes(goal) ||
    !Array.isArray(records)
  ) return { status: 'invalid' };

  const originals = new Map();
  for (const record of records) {
    if (!valid(record, batch)) return { status: 'invalid' };
    const prior = originals.get(record.id);
    if (prior && (prior.kind !== record.kind || prior.value !== record.value))
      return { status: 'invalid' };
    originals.set(record.id, record);
  }

  // Both camera angles describe the same staff. More photos do not win a vote.
  const evidence = [...originals.values()];
  const values = (kind) => new Set(
    evidence.filter((r) => r.source === sources.get(kind)).map((r) => r.value),
  );
  const post = values('post');
  const base = values('base');
  const meter = values('meter');
  const staff = values('face');
  const isolate = base.has('shifted');
  const receipt = { isolate, ids: [...originals.keys()] };
  const hold = (reason) => ({ ...receipt, status: 'hold', reason });
  const [mark] = post;
  if (goal === 'post') {
    if (post.size !== 1) return hold(post.size ? 'conflict' : 'missing');
    return { ...receipt, status: 'post', value: mark };
  }

  if (isolate) return hold('shifted');
  if (meter.size > 1 || staff.size > 1 || post.size > 1) return hold('conflict');
  if (!meter.size || !staff.size) return hold('missing');
  if (!base.has('aligned')) return hold('datum');
  const [sensor] = meter;
  const [reading] = staff;
  // This R1 route has a reachable post. Even agreeing readings can contradict it.
  if (sensor !== reading && relation(sensor) === relation(reading)) return hold('conflict');
  if (!mark) return hold('post');
  if (mark !== relation(reading)) return hold('conflict');
  if (sensor === reading) return { ...receipt, status: 'meter', value: sensor };
  return { ...receipt, status: 'staff', value: reading };
}
