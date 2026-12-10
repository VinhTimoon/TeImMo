import fs from 'node:fs';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import {validateEvidence} from './evidence.mjs';

export const digest = value => createHash('sha256').update(value).digest('hex');
export function assert(condition, message) {
  if (!condition) throw new Error(message);
}
export function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
}
export function write(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const temporary = file + '.' + randomUUID() + '.tmp';
  try {
    fs.writeFileSync(temporary, text, { flag: 'wx' });
    for(let attempt=0;;attempt++){
      try{fs.renameSync(temporary,file);break;}
      catch(error){
        if(process.platform!=='win32'||!['EPERM','EACCES','EBUSY'].includes(error.code)||attempt>=4)throw error;
        // A short-lived Windows reader can prevent atomic replacement of an open file.
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,25*(attempt+1));
      }
    }
  } finally {
    if (fs.existsSync(temporary)) fs.unlinkSync(temporary);
  }
}
export function relativeFile(root, name) {
  assert(typeof name === 'string' && name.length > 0 && !path.isAbsolute(name), 'Expected relative file path');
  assert(!/[\\:\x00-\x1f]/.test(name), 'Use forward slashes in file paths');
  const parts = name.split('/');
  assert(parts.every(part => part && part !== '.' && part !== '..' && !/[. ]$/.test(part)), 'Invalid path segment');
  assert(parts.every(part => !/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i.test(part)), 'Reserved Windows filename');
  let target = root;
  for (const part of parts) {
    target = path.join(target, part);
    const stat = fs.lstatSync(target, { throwIfNoEntry: false });
    assert(!stat?.isSymbolicLink(), 'Symlink destination refused: ' + name);
  }
  return target;
}
export function inventory(root) {
  const git = spawnSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z'], {
    cwd: root, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024
  });
  assert(git.status === 0, 'Git inventory failed');
  return [...new Set(git.stdout.split('\0').filter(Boolean))].sort()
    .filter(name => !name.startsWith('.harness/'));
}
export function snapshot(root) {
  const names = inventory(root);
  // Approved documents remain covered even when a repository ignores them.
  const specs = path.join(root, 'harness-spec');
  if (fs.existsSync(specs)) {
    for (const name of fs.readdirSync(specs)) names.push('harness-spec/' + name);
  }
  return digest([...new Set(names)].sort().map(name => {
    const file = relativeFile(root, name);
    const stat = fs.lstatSync(file, { throwIfNoEntry: false });
    if (!stat) return name + ':deleted';
    assert(stat.isFile(), 'Snapshot currently requires ordinary files: ' + name);
    return name + ':' + (stat.mode & 0o111) + ':' + digest(fs.readFileSync(file));
  }).join('\n'));
}
export function contractDigest(root) {
  const files=['brief.md', 'requirements.md', 'design.md', 'tasks.md', 'checks.json', 'traceability.json'];
  for(const name of ['domain.json','obligations.json'])if(fs.existsSync(path.join(root,'harness-spec',name)))files.push(name);
  return digest(files
    .map(name => name + ':' + digest(fs.readFileSync(path.join(root, 'harness-spec', name)))).join('\n'));
}
export function testDigest(root, checks) {
  return digest([...new Set(checks.flatMap(check => check.files))].sort()
    .map(name => name + ':' + digest(fs.readFileSync(relativeFile(root, name)))).join('\n'));
}
export function analyze(root) {
  const folder = path.join(root, 'harness-spec');
  for (const name of ['brief.md', 'requirements.md', 'design.md', 'tasks.md']) {
    assert(fs.readFileSync(path.join(folder, name), 'utf8').trim().length > 20, 'Missing content in ' + name);
  }
  const checks = readJson(path.join(folder, 'checks.json'));
  assert(Array.isArray(checks) && checks.length > 0, 'Acceptance commands required');
  const checkIds = new Set();
  for (const check of checks) {
    assert(typeof check.id === 'string' && /^[\w-]+$/.test(check.id) && !checkIds.has(check.id), 'Check ID must be unique');
    checkIds.add(check.id);
    validateEvidence(check);
    assert(Array.isArray(check.argv) && check.argv.length && check.argv.every(x => typeof x === 'string' && x.length), 'Check argv required');
    assert(Array.isArray(check.files) && check.files.length > 0, 'Acceptance file list required');
    for (const name of check.files) assert(fs.statSync(relativeFile(root, name)).isFile(), 'Acceptance file missing');
    // Static test-path literals are evidence dependencies, not editable product source.
    const referenced=[...check.argv];
    for(const name of check.files){
      const text=fs.readFileSync(relativeFile(root,name),'utf8');
      for(const match of text.matchAll(/["'`]([A-Za-z0-9_./\\-]+\.[A-Za-z0-9_-]+)["'`]/g)){
        referenced.push(match[1]);
        referenced.push(path.relative(root,path.resolve(root,path.dirname(name),match[1])).replaceAll('\\','/'));
      }
    }
    for(const ref of referenced){
      const name=ref.replaceAll('\\','/').replace(/^\.\//,'');
      if(!/^(tests|acceptance)\//.test(name)||name.split('/').includes('..'))continue;
      const file=relativeFile(root,name);
      if(fs.existsSync(file)&&fs.statSync(file).isFile())assert(check.files.includes(name),'Unfrozen test dependency: '+name+' required by '+check.id+'; include runner, assertions and local helpers in check.files');
    }
    assert(check.timeoutMs === undefined || Number.isInteger(check.timeoutMs) && check.timeoutMs > 0 && check.timeoutMs <= 3600000, 'Invalid test timeout');
  }
  const trace = readJson(path.join(folder, 'traceability.json'));
  assert(Array.isArray(trace.criteria) && trace.criteria.length > 0 && trace.criteria.every(id => typeof id === 'string' && /^AC-\d+$/.test(id)), 'criteria must list AC IDs');
  assert(new Set(trace.criteria).size === trace.criteria.length, 'Duplicate criterion');
  const markdownIds = new Set(fs.readFileSync(path.join(folder, 'requirements.md'), 'utf8').match(/\bAC-\d+\b/g) || []);
  assert(trace.criteria.every(id => markdownIds.has(id)) && [...markdownIds].every(id => trace.criteria.includes(id)), 'Traceability and requirements must contain the same AC IDs');
  assert(Array.isArray(trace.tasks) && trace.tasks.length > 0, 'Tasks required in traceability');
  const taskIds = new Set();
  const taskText = fs.readFileSync(path.join(folder, 'tasks.md'), 'utf8');
  for (const task of trace.tasks) {
    assert(typeof task.id === 'string' && /^T-\d+$/.test(task.id) && !taskIds.has(task.id), 'Unique T-number task IDs required');
    assert(new RegExp('\\b' + task.id + '\\b').test(taskText), 'Task ID absent from tasks.md: ' + task.id);
    taskIds.add(task.id);
    assert(Array.isArray(task.criteria) && task.criteria.length && task.criteria.every(id => trace.criteria.includes(id)), 'Task criterion references invalid');
    assert(Array.isArray(task.dependsOn), 'dependsOn array required');
    if(task.files!==undefined){assert(Array.isArray(task.files)&&task.files.length,'Task files required');task.files.forEach(name=>relativeFile(root,name));}
    if(task.checks!==undefined){
      assert(Array.isArray(task.checks)&&task.checks.length&&task.checks.every(id=>checkIds.has(id)),'Invalid task checks');
      assert(task.criteria.every(ac=>task.checks.some(id=>checks.find(c=>c.id===id)?.evidence?.tests.some(t=>t.criteria.includes(ac)))),'Task checks do not cover its criteria');
    }
  }
  const declaredTasks = new Set(taskText.match(/\bT-\d+\b/g) || []);
  assert([...declaredTasks].every(id => taskIds.has(id)), 'tasks.md contains an unmapped task');
  const visited = new Set(), active = new Set(), order = [];
  function visit(id) {
    assert(taskIds.has(id), 'Unknown task dependency: ' + id);
    assert(!active.has(id), 'Task dependency cycle at ' + id);
    if (visited.has(id)) return;
    active.add(id);
    for (const dependency of trace.tasks.find(task => task.id === id).dependsOn) visit(dependency);
    active.delete(id);
    visited.add(id);
    order.push(id);
  }
  for (const id of taskIds) visit(id);
  assert(Array.isArray(trace.coverage), 'coverage array required');
  const coverage = trace.criteria.map(id => {
    const row = trace.coverage.find(item => item.criterion === id);
    assert(row && Array.isArray(row.checks) && row.checks.length && row.checks.every(check => checkIds.has(check)), 'Missing or invalid test mapping for ' + id);
    assert(row.checks.some(checkId=>checks.find(c=>c.id===checkId)?.evidence?.tests.some(t=>t.criteria.includes(id))), 'Missing named test mapping for ' + id);
    const tasks = trace.tasks.filter(task => task.criteria.includes(id)).map(task => task.id);
    assert(tasks.length > 0, 'Criterion has no implementation task: ' + id);
    return { criterion: id, tasks, checks: row.checks };
  });
  assert(trace.coverage.length === trace.criteria.length, 'Duplicate or extra coverage mapping');
  for(const check of checks)for(const test of check.evidence?.tests||[])assert(test.criteria.every(id=>trace.criteria.includes(id)), 'Test references unknown criterion');
  return { checks, trace, coverage, order };
}
export function applyFiles(root, stage, files, frozen = []) {
  assert(Array.isArray(files), 'files must be an array');
  const required = {
    discussion: ['harness-spec/brief.md'],
    requirements: ['harness-spec/requirements.md'],
    design: ['harness-spec/design.md'],
    tasks: ['harness-spec/tasks.md', 'harness-spec/checks.json'],
    analysis: ['harness-spec/traceability.json', 'harness-spec/analysis.md'],
    planning: ['harness-spec/brief.md','harness-spec/requirements.md','harness-spec/design.md','harness-spec/tasks.md','harness-spec/checks.json','harness-spec/traceability.json','harness-spec/analysis.md']
  };
  for (const name of required[stage] || []) assert(files.some(file => file.path === name), 'Missing proposed artifact: ' + name);
  const seen = new Set();
  const allowed = {
    discussion: ['harness-spec/brief.md'],
    requirements: ['harness-spec/requirements.md'],
    design: ['harness-spec/design.md'],
    analysis: ['harness-spec/traceability.json', 'harness-spec/analysis.md']
  };
  const entries = files.map(file => {
    assert(typeof file.content === 'string', 'Each proposal needs full text content');
    const name = file.path;
    const destination = relativeFile(root, name);
    const folded = name.toLowerCase();
    assert(!seen.has(folded), 'Duplicate file proposal');
    seen.add(folded);
    assert(!['.git', '.harness'].some(prefix => folded === prefix || folded.startsWith(prefix + '/')), 'Protected path');
    assert(!['review-spec', 'review-quality'].includes(stage), 'Reviews cannot change files');
    if (allowed[stage]) assert(allowed[stage].includes(name)||name==='harness-spec/domain.json', 'Unexpected ' + stage + ' file: ' + name);
    if (['implementation', 'repair'].includes(stage)) {
      assert(!folded.startsWith('harness-spec/') && !frozen.some(item => item.toLowerCase() === folded), 'Frozen acceptance contract');
    }
    if (stage === 'tasks'||stage==='planning') {
      if(stage==='planning')assert(required.planning.includes(name)||name==='harness-spec/domain.json'||name.startsWith('tests/')||name.startsWith('acceptance/'),'Small planning may create only contract and acceptance files');
      else
      assert(name === 'harness-spec/tasks.md' || name === 'harness-spec/checks.json' || name==='harness-spec/domain.json' ||
        name.startsWith('tests/') || name.startsWith('acceptance/'), 'Planning may create only tasks, checks and acceptance test files');
      if (!name.startsWith('harness-spec/')) assert(!fs.existsSync(destination)||fs.readFileSync(destination,'utf8')===file.content, 'Use a new acceptance test file; preserve existing tests');
    }
    const existed = fs.existsSync(destination);
    assert(!existed || fs.statSync(destination).isFile(), 'Destination is not a file');
    return { destination, content: file.content, previous: existed ? fs.readFileSync(destination) : null };
  });
  // Roll back ordinary write errors. A process crash is recovered via the persisted journal.
  const journal = path.join(root, '.harness', 'pending-writes.json');
  write(journal, JSON.stringify(entries.map(entry => ({
    path: path.relative(root, entry.destination).replaceAll('\\', '/'),
    previous: entry.previous?.toString('base64') ?? null,
    proposedHash: digest(Buffer.from(entry.content))
  }))));
  try {
    for (const entry of entries) write(entry.destination, entry.content);
  } catch (error) {
    recoverWrites(root);
    throw error;
  }
  fs.unlinkSync(journal);
}
export function recoverWrites(root) {
  const journal = path.join(root, '.harness', 'pending-writes.json');
  if (!fs.existsSync(journal)) return;
  const entries=readJson(journal);
  assert(Array.isArray(entries),'Invalid recovery journal');
  // Check the entire batch before rollback so a conflict leaves all evidence intact.
  for (const entry of entries) {
    assert(!['.git', '.harness'].some(prefix => entry.path.toLowerCase() === prefix || entry.path.toLowerCase().startsWith(prefix + '/')), 'Invalid recovery journal');
    const file = relativeFile(root, entry.path);
    const exists=fs.existsSync(file),old=entry.previous===null?null:digest(Buffer.from(entry.previous,'base64'));
    const actual=exists?digest(fs.readFileSync(file)):null;
    assert(entry.proposedHash&&/^[a-f0-9]{64}$/.test(entry.proposedHash)||actual===old,'Recovery conflict: legacy journal cannot establish file ownership: '+entry.path+'. Preserve edits and inspect the journal before recovery.');
    assert(actual===old||actual===entry.proposedHash,'Recovery conflict: file changed after interrupted write: '+entry.path+'. Preserve edits and inspect the journal before recovery.');
  }
  for (const entry of entries) {
    const file=relativeFile(root,entry.path);
    if (entry.previous === null) {
      if (fs.existsSync(file)) fs.unlinkSync(file);
    } else write(file, Buffer.from(entry.previous, 'base64'));
  }
  fs.unlinkSync(journal);
}
