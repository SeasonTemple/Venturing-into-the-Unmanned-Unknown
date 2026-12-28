// In-memory rehearsal for the paper trials. Only the host can supply originals
// or change the approved route and procedure. The rover sees one view at a time.
import { review } from './admission.mjs';

export function createStation() {
  const batches = new Map();
  let current;
  let branch = false;
  let enabled = false;
  let mayVisit = false;
  let mayFile = false;

  function configure(policy) {
    branch = policy.branch === true;
    enabled = policy.enabled === true;
    // A grant applies to a new assignment. A revocation takes effect immediately.
    mayVisit &&= branch;
    mayFile &&= enabled;
  }

  function start({ batch, goal, mode }) {
    if (!['return', 'deliver'].includes(mode) || review({ batch, goal, records: [] }).status === 'invalid')
      throw new TypeError('Invalid R1 assignment');
    if (!batches.has(batch)) batches.set(batch, { records: [], events: [] });
    const sheet = batches.get(batch);
    const tried = new Set();
    mayVisit = branch;
    mayFile = enabled;
    const has = kind => sheet.records.some(r => r.kind === kind);
    const assess = () => review({ batch, goal, records: sheet.records });

    // Request only missing observations. A failed shot can be tried once per view.
    function next() {
      if (current !== task) return null;
      const missing = kind => !tried.has(kind) && !has(kind);
      if (goal === 'post') return missing('post') ? 'post' : null;
      if (assess().isolate) return null;
      if (missing('meter')) return 'meter';
      if (!has('face') && !has('side')) {
        if (missing('face')) return 'face';
        if (missing('side')) return 'side';
      }
      if (missing('post')) return 'post';
      if (mayVisit && missing('base')) return 'base';
      return null;
    }

    function store(record, actor) {
      const result = review({ batch, goal, records: [...sheet.records, record] });
      if (result.status === 'invalid') return 'invalid';
      if (sheet.records.some(r => r.id === record.id)) return 'duplicate';
      const { id, kind, source, value } = record;
      sheet.records.push({ id, batch, kind, source, value, actor });
      // A late contradiction can arrive while pursuing the other goal. Invalidate
      // only the affected conclusion. Keep the original receipt and all its sources.
      for (const [index, event] of sheet.events.entries()) {
        if (event.type !== 'filed' || sheet.events.some(e => e.retracts === index)) continue;
        const check = review({ batch, goal: event.goal, records: sheet.records });
        if (check.status === 'hold') {
          sheet.events.push({ type: 'withdrawn', retracts: index, reason: check.reason, evidence: id });
        }
      }
      return 'stored';
    }

    // A reply is bound to the exact live request, even for two jobs in one batch.
    function receive(kind, record) {
      if (!kind || kind !== next()) return 'stale';
      tried.add(kind);
      if (record === null) return 'unreadable';
      return record?.kind === kind ? store(record, 'rover') : 'invalid';
    }

    function submit() {
      if (current !== task) return { status: 'stale' };
      const decision = assess();
      if (!mayFile) return { status: 'paused' };
      if (decision.status === 'hold') return decision;
      // A range observation can never create a point. Replaying a receipt is harmless.
      if (!sheet.events.some(e => e.goal === goal)) {
        sheet.events.push({ type: 'filed', goal, ...structuredClone(decision) });
      }
      return decision;
    }

    const task = {
      next, receive,
      // Trusted host operation for observations taken by the player, not by the rover.
      inspect: record => current === task ? store(record, 'player') : 'stale',
      submit,
      arrive() {
        if (current !== task) return { status: 'stale' };
        if (next()) return { status: 'unfinished' };
        return mode === 'return' ? { status: 'waiting' } : submit();
      },
    };
    current = task;
    return Object.freeze(task);
  }

  function history(batch) {
    const sheet = batches.get(batch);
    if (!sheet) return undefined;
    const point = sheet.events.find((e, i) => e.goal === 'level' &&
      !sheet.events.some(event => event.retracts === i));
    return structuredClone({ ...sheet, point: point?.value });
  }

  return { configure, start, history };
}
