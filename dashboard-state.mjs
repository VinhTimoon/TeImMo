import fs from 'node:fs';
import {snapshot, relativeFile} from './artifacts.mjs';
import {environmentFingerprint} from './evidence.mjs';

const MAX_JSON_BYTES = 2 * 1024 * 1024;

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isOrdinaryDirectory(stat) {
  return Boolean(stat) && !stat.isSymbolicLink() && stat.isDirectory();
}

function requireOrdinaryDirectory(file, label) {
  const first = fs.lstatSync(file, {bigint: true, throwIfNoEntry: false});
  if (!isOrdinaryDirectory(first)) {
    throw new Error(label + ' must be an ordinary directory');
  }
  const confirmed = fs.lstatSync(file, {bigint: true, throwIfNoEntry: false});
  if (!isOrdinaryDirectory(confirmed) || !sameDirectoryIdentity(first, confirmed)) {
    throw new Error(label + ' changed while being acquired');
  }
  return confirmed;
}

function sameIdentity(left, right) {
  return left.dev === right.dev &&
    left.ino === right.ino &&
    left.mode === right.mode &&
    left.size === right.size &&
    left.mtimeNs === right.mtimeNs &&
    left.ctimeNs === right.ctimeNs;
}

function sameDirectoryIdentity(left, right) {
  return left.dev === right.dev && left.ino === right.ino &&
    left.mode === right.mode && left.birthtimeNs === right.birthtimeNs;
}

function assertHarnessIdentity(harness, expected) {
  const current = fs.lstatSync(harness, {bigint: true, throwIfNoEntry: false});
  if (!isOrdinaryDirectory(current) || !sameDirectoryIdentity(expected, current)) {
    throw new Error('.harness changed while being read; file changed before reading');
  }
}

function readBoundedJson(root, name, harnessIdentity) {
  const harness = relativeFile(root, '.harness');
  assertHarnessIdentity(harness, harnessIdentity);
  const file = relativeFile(root, name);
  const before = fs.lstatSync(file, {bigint: true, throwIfNoEntry: false});
  if (!before || before.isSymbolicLink() || !before.isFile()) {
    throw new Error(name + ' must be an ordinary file');
  }
  if (before.size > BigInt(MAX_JSON_BYTES)) throw new Error(name + ' exceeds the read limit');

  const flags = fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW ?? 0);
  let descriptor;
  try {
    descriptor = fs.openSync(file, flags);
  } catch {
    throw new Error(name + ' could not be opened as an ordinary file');
  }

  try {
    assertHarnessIdentity(harness, harnessIdentity);
    const opened = fs.fstatSync(descriptor, {bigint: true});
    if (!opened.isFile()) throw new Error(name + ' must be an ordinary file');
    if (!sameIdentity(before, opened)) throw new Error(name + ' changed before reading');
    if (opened.size > BigInt(MAX_JSON_BYTES)) throw new Error(name + ' exceeds the read limit');

    const buffer = Buffer.allocUnsafe(MAX_JSON_BYTES + 1);
    let length = 0;
    while (length < buffer.length) {
      const count = fs.readSync(descriptor, buffer, length, buffer.length - length, null);
      if (count === 0) break;
      length += count;
    }
    if (length > MAX_JSON_BYTES) throw new Error(name + ' exceeds the read limit');

    const finished = fs.fstatSync(descriptor, {bigint: true});
    const after = fs.lstatSync(file, {bigint: true, throwIfNoEntry: false});
    assertHarnessIdentity(harness, harnessIdentity);
    if (!finished.isFile() || !after || after.isSymbolicLink() || !after.isFile() ||
        !sameIdentity(opened, finished) || !sameIdentity(finished, after)) {
      throw new Error(name + ' changed while being read');
    }

    const text = new TextDecoder('utf-8', {fatal: true})
      .decode(buffer.subarray(0, length))
      .replace(/^\uFEFF/, '');
    return JSON.parse(text);
  } finally {
    fs.closeSync(descriptor);
  }
}

function strings(value) {
  return Array.isArray(value) ? value.filter(item => typeof item === 'string') : [];
}

function sanitizeRouting(state, config) {
  const overrides = Object.fromEntries(
    Object.entries(isRecord(config.routes) ? config.routes : {}).flatMap(([name, route]) => {
      if (!isRecord(route)) return [];
      const value = {};
      if (typeof route.agent === 'string') value.agent = route.agent;
      if (typeof route.model === 'string') value.model = route.model;
      return [[name, value]];
    })
  );

  return {
    default: {
      agent: typeof state.agent === 'string' ? state.agent : null,
      model: typeof state.model === 'string' ? state.model : null
    },
    overrides
  };
}

function sanitizeTasks(taskRuns) {
  return taskRuns.filter(isRecord).map(task => ({
    id: typeof task.id === 'string' ? task.id : '',
    status: typeof task.status === 'string' ? task.status : '',
    criteria: strings(task.criteria)
  }));
}

function sanitizeChecks(checks) {
  return checks.filter(isRecord).map(check => ({
    id: typeof check.id === 'string' ? check.id : '',
    code: typeof check.code === 'number' || check.code === null ? check.code : null,
    evidenceValid: check.evidence?.valid === true,
    tests: (Array.isArray(check.evidence?.tests) ? check.evidence.tests : [])
      .filter(isRecord)
      .map(test => ({
        id: typeof test.id === 'string' ? test.id : '',
        name: typeof test.name === 'string' ? test.name : '',
        status: typeof test.status === 'string' ? test.status : ''
      }))
  }));
}

function sanitizeCoverage(coverage) {
  return (Array.isArray(coverage) ? coverage : []).filter(isRecord).map(row => ({
    criterion: typeof row.criterion === 'string' ? row.criterion : '',
    tasks: strings(row.tasks),
    checks: strings(row.checks)
  }));
}

function sanitizeEvents(history) {
  return history.slice(-100).filter(isRecord).map(event => ({
    at: typeof event.at === 'string' ? event.at : '',
    stage: typeof event.stage === 'string' ? event.stage : '',
    status: typeof event.status === 'string' ? event.status : '',
    agent: typeof event.agent === 'string' ? event.agent : '',
    model: typeof event.model === 'string' ? event.model : ''
  }));
}

function validateState(state) {
  if (!isRecord(state)) throw new Error('Persisted state must be an object');
  for (const field of ['title', 'phase', 'status']) {
    if (typeof state[field] !== 'string') throw new Error('Persisted state needs string ' + field);
  }
  for (const field of ['history', 'taskRuns', 'checks']) {
    if (field === 'taskRuns' && state[field] === null) continue;
    if (state[field] !== undefined && !Array.isArray(state[field])) {
      throw new Error('Persisted state ' + field + ' must be an array');
    }
  }
}

function lockExists(root) {
  const lock = relativeFile(root, '.harness/lock');
  const stat = fs.lstatSync(lock, {throwIfNoEntry: false});
  if (stat?.isSymbolicLink()) throw new Error('Symlinked lock refused');
  return stat !== undefined;
}

export function buildStatus(root) {
  const harness = relativeFile(root, '.harness');
  const harnessIdentity = requireOrdinaryDirectory(harness, '.harness');

  const state = readBoundedJson(root, '.harness/state.json', harnessIdentity);
  const config = readBoundedJson(root, '.harness/config.json', harnessIdentity);
  assertHarnessIdentity(harness, harnessIdentity);
  validateState(state);
  if (!isRecord(config)) throw new Error('Persisted configuration must be an object');

  let status = state.status;
  if (state.phase === 'complete') {
    const completeAndFresh = state.evidenceVersion === 1 &&
      state.sourceHash === snapshot(root) &&
      state.environmentHash === environmentFingerprint(root, config);
    status = completeAndFresh ? 'PASS' : 'STALE';
  }

  const metrics = isRecord(state.metrics) ? state.metrics : {};

  return {
    schemaVersion: 1,
    title: state.title,
    phase: state.phase,
    status,
    busy: lockExists(root),
    routing: sanitizeRouting(state, config),
    metrics: {
      calls: Number.isFinite(metrics.calls) ? metrics.calls : 0,
      agentMs: Number.isFinite(metrics.agentMs) ? metrics.agentMs : 0
    },
    tasks: sanitizeTasks(state.taskRuns || []),
    checks: sanitizeChecks(state.checks || []),
    coverage: sanitizeCoverage(state.coverage),
    events: sanitizeEvents(state.history || [])
  };
}
