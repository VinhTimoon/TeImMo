#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createHash, randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

const root = process.cwd();
const profiles = { claude: '--claude-skills', codex: '--codex-skills', gemini: '--gemini-skills', antigravity: '--antigravity', cursor: '--cursor-skills', copilot: '--copilot-skills', opencode: '--opencode-skills', devin: '--devin' };
const sha = data => createHash('sha256').update(data).digest('hex');
const json = file => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
const fail = message => { throw new Error(message); };
function safe(relative) {
  if (path.isAbsolute(relative) || relative.split(/[\\/]/).some(s => s === '..')) fail('Invalid workspace path: ' + relative);
  let target = root;
  for (const part of relative.split(/[\\/]/).filter(Boolean)) {
    target = path.join(target, part);
    if (fs.lstatSync(target, {throwIfNoEntry:false})?.isSymbolicLink()) fail('Refusing to follow link: ' + relative);
  }
  return target;
}
function save(relative, data) {
  const file = safe(relative);
  fs.mkdirSync(path.dirname(file), {recursive:true});
  const tmp = file + '.' + randomUUID() + '.tmp';
  try { fs.writeFileSync(tmp, data, {flag:'wx'}); fs.renameSync(tmp,file); }
  finally { if (fs.existsSync(tmp)) fs.unlinkSync(tmp); }
}
function git(args) {
  const call = spawnSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:64*1024*1024});
  if (call.status !== 0) fail(call.error?.message || call.stderr || 'Git failed');
  return call.stdout;
}
function assertRoot() {
  if (fs.realpathSync(git(['rev-parse','--show-toplevel']).trim()) !== fs.realpathSync(root)) fail('Run at the root of the intended Git checkout.');
}
function* files(base, sub='') {
  for (const e of fs.readdirSync(path.join(base,sub),{withFileTypes:true})) {
    const name = sub ? sub + '/' + e.name : e.name;
    if (e.isDirectory()) yield* files(base,name);
    else if (e.isFile()) yield name;
    else fail('Unexpected link in rendered profile: ' + name);
  }
}
function init(agent) {
  if (!Object.hasOwn(profiles, agent)) fail('Choose a profile: ' + Object.keys(profiles).join(', '));
  const require = createRequire(import.meta.url);
  const installer = path.join(path.dirname(require.resolve('cc-sdd/package.json')), 'dist', 'cli.js');
  const staging = fs.mkdtempSync(path.join(os.tmpdir(),'sddh-render-'));
  try {
    const result = spawnSync(process.execPath,[installer,profiles[agent],'--lang','vi','--yes'],{cwd:staging,encoding:'utf8'});
    if (result.status !== 0) fail(result.error?.message || result.stderr || 'Profile rendering failed');
    const stateFile = '.sddh/profile.json';
    const previous = fs.existsSync(safe(stateFile)) ? json(safe(stateFile)).owned : {};
    const owned = {...previous}, updates = [], kept = [];
    const generated = [...files(staging)];
    for (const name of generated) {
      const target = safe(name), data = fs.readFileSync(path.join(staging,name)), digest = sha(data);
      const current = fs.existsSync(target) ? sha(fs.readFileSync(target)) : null;
      if (current === digest) { if (previous[name]) owned[name] = digest; continue; }
      if (current && current !== previous[name]) {
        if (name.includes('/skills/') || name.includes('/agents/')) fail('Existing customized profile file: ' + name + '. Use a separate checkout or reconcile it before switching.');
        kept.push(name); continue;
      }
      updates.push({name,data}); owned[name] = digest;
    }
    for (const {name,data} of updates) save(name,data);
    save(stateFile, JSON.stringify({agent,upstream:'cc-sdd@3.1.0',owned},null,2));
    console.log('Active profile: ' + agent + ' | ' + generated.filter(x=>x.endsWith('/SKILL.md')).length + ' skills | ' + updates.length + ' files written');
    if (kept.length) console.log('Kept existing project guidance/templates: ' + kept.join(', '));
    console.log('Start with kiro-discovery inside the agent. For Codex use $kiro-discovery.');
  } finally { fs.rmSync(staging,{recursive:true,force:true}); }
}
function snapshot(featureDir) {
  const digest = createHash('sha256');
  const headCall = spawnSync('git',['rev-parse','--verify','HEAD'],{encoding:'utf8'});
  const head = headCall.status === 0 ? headCall.stdout.trim() : 'unborn';
  digest.update(head + '\0');
  const names = new Set(git(['ls-files','--cached','--others','--exclude-standard','-z']).split('\0').filter(Boolean));
  // Some projects ignore .kiro; bind the acceptance contract to the result anyway.
  for (const doc of ['spec.json','brief.md','requirements.md','design.md','tasks.md','review.md','checks.json']) names.add(featureDir+'/'+doc);
  for (const name of [...names].sort()) {
    if (name.startsWith('.sddh/')) continue;
    const file = path.join(root,name), stat = fs.lstatSync(file,{throwIfNoEntry:false});
    let value = 'missing';
    if (stat?.isSymbolicLink()) value = 'link:' + fs.readlinkSync(file);
    else if (stat?.isFile()) value = (stat.mode & 0o111) + ':' + sha(fs.readFileSync(file));
    else if (stat) fail('Snapshot requires a single ordinary Git checkout; unsupported entry: ' + name);
    digest.update(name + '\0' + value + '\0');
  }
  return {head,hash:digest.digest('hex')};
}
const phases = ['requirements','design','tasks'];
function inspect(key) {
  if (!/^[a-z0-9][a-z0-9_-]{0,79}$/i.test(key || '')) fail('Provide a feature ID containing letters, digits, hyphens or underscores.');
  const dir = '.kiro/specs/' + key;
  const read = n => fs.existsSync(safe(dir+'/'+n)) ? fs.readFileSync(safe(dir+'/'+n),'utf8').trim() : '';
  const metadata = read('spec.json') ? json(safe(dir+'/spec.json')) : {};
  const stages = [];
  stages.push(['Discovery',read('brief.md') ? 'RECORDED' : 'OPTIONAL / no brief']);
  for (const phase of phases) {
    const present = read(phase+'.md');
    const approved = metadata.approvals?.[phase]?.approved === true;
    stages.push([phase,!present ? 'MISSING' : approved ? 'APPROVED' : 'AWAITING APPROVAL']);
  }
  const boxes = [...read('tasks.md').matchAll(/^\s*[-*]\s+\[([ xX])\]\s+\S/gm)];
  const done = boxes.filter(m=>m[1].toLowerCase()==='x').length;
  stages.push(['Implementation',done + '/' + boxes.length + ' tasks checked']);
  const review = read('review.md');
  stages.push(['Review',review ? 'RECORDED' : 'MISSING review.md']);
  return {dir,stages,ready:stages.slice(1,4).every(x=>x[1]==='APPROVED') && boxes.length>0 && done===boxes.length && Boolean(review)};
}
function loadChecks(dir) {
  const file = safe(dir+'/checks.json');
  if (!fs.existsSync(file)) fail('Missing acceptance commands in '+dir+'/checks.json');
  const checks = json(file);
  if (!Array.isArray(checks) || !checks.length) fail('checks.json must be a non-empty array');
  const ids = new Set();
  for (const c of checks) {
    if (!c || typeof c.id!=='string' || !/^[A-Za-z0-9_-]+$/.test(c.id) || ids.has(c.id)) fail('Check IDs must be unique identifiers');
    if (!Array.isArray(c.argv) || !c.argv.length || !c.argv.every(v=>typeof v==='string') || !c.argv[0]) fail('Missing argv for '+c.id);
    if (c.timeoutMs!==undefined && (!Number.isInteger(c.timeoutMs) || c.timeoutMs<1 || c.timeoutMs>3600000)) fail('Invalid timeoutMs for '+c.id);
    ids.add(c.id);
  }
  return checks;
}
function report(key, evidence, stage, verdict) {
  const lines = ['# '+key,'','Result: **'+verdict+'**','','| Phase | Status |','|---|---|',...stage.stages.map(([a,b])=>'| '+a+' | '+b+' |'), '| Acceptance | '+(evidence?.status || 'NOT RUN')+' |'];
  if (evidence) {
    lines.push('','Run: '+evidence.id,'','Git HEAD: '+evidence.source.head,'','Source SHA-256: '+evidence.source.hash,'');
    for (const c of evidence.checks) lines.push('- '+c.id+' — '+c.status+' ('+c.ms+' ms), exit '+String(c.exit)+', log: '+c.log);
    if (evidence.reason) lines.push('',evidence.reason);
  }
  return lines.join('\n')+'\n';
}
function verify(key) {
  const stage = inspect(key), id = new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomUUID().slice(0,8);
  const folder = '.sddh/runs/'+key+'/'+id;
  const source = snapshot(stage.dir), checks = [];
  let reason = '', status = 'PASS';
  try {
    for (const c of loadChecks(stage.dir)) {
      const now = Date.now();
      const run = spawnSync(c.argv[0],c.argv.slice(1),{cwd:root,shell:false,timeout:c.timeoutMs ?? 120000,maxBuffer:8*1024*1024,encoding:'utf8',windowsHide:true});
      const result = run.error || run.signal || run.status===null ? 'BLOCKED' : run.status===0 ? 'PASS' : 'FAIL';
      const log = folder+'/'+c.id+'.log';
      save(log,[JSON.stringify(c.argv),run.stdout,run.stderr,run.error?.message,run.signal].filter(Boolean).join('\n'));
      checks.push({id:c.id,argv:c.argv,ms:Date.now()-now,exit:run.status,status:result,log});
    }
    if (checks.some(c=>c.status==='BLOCKED')) status='BLOCKED';
    else if (checks.some(c=>c.status==='FAIL')) status='FAIL';
    if (snapshot(stage.dir).hash!==source.hash) {status='STALE';reason='Source changed during verification.';}
  } catch(e) {status='BLOCKED';reason=e.message;}
  const verdict = status==='PASS' && !stage.ready ? 'INCOMPLETE' : status;
  const evidence = {id,source,status,checks,reason};
  save(folder+'/result.json',JSON.stringify(evidence,null,2));
  const summary = report(key,evidence,stage,verdict);
  save(folder+'/report.md',summary);
  save('.sddh/runs/'+key+'/latest.json',JSON.stringify({id}));
  console.log(summary+'Evidence: '+folder+'/report.md');
  if (verdict!=='PASS') process.exitCode=1;
}
function status(key,handoff) {
  const stage = inspect(key);
  const pointer = safe('.sddh/runs/'+key+'/latest.json');
  let evidence=null, verdict='NOT VERIFIED';
  if (fs.existsSync(pointer)) {
    const {id} = json(pointer);
    if (typeof id!=='string' || !/^[\w-]+$/.test(id)) fail('Invalid run pointer');
    evidence=json(safe('.sddh/runs/'+key+'/'+id+'/result.json'));
    verdict = snapshot(stage.dir).hash!==evidence.source.hash ? 'STALE' : evidence.status;
    if (verdict==='PASS' && !stage.ready) verdict='INCOMPLETE';
  }
  console.log(report(key,evidence,stage,verdict));
  if (handoff) console.log('Read '+stage.dir+'/{spec.json,brief.md,requirements.md,design.md,tasks.md,review.md,checks.json} where present. Resume the first unfinished phase. Preserve approved scope. Read the latest check logs above before editing. After changes run sddh verify '+key+'.');
}
const help = 'sddh init <'+Object.keys(profiles).join('|')+'>\nsddh status <feature>\nsddh handoff <feature>\nsddh verify <feature>\nRun from the Git root. See README for checks.json and native agent steps.';
function main() {
  const [cmd,arg,...extra] = process.argv.slice(2);
  if (!cmd || cmd==='--help' || cmd==='-h') return console.log(help);
  if (extra.length || !['init','status','handoff','verify'].includes(cmd)) fail(help);
  assertRoot();
  if (cmd==='status' || cmd==='handoff') return status(arg,cmd==='handoff');
  const base=safe('.sddh'); fs.mkdirSync(base,{recursive:true});
  const ignore=safe('.sddh/.gitignore');
  if (!fs.existsSync(ignore)) fs.writeFileSync(ignore,'*\n',{flag:'wx'});
  const lock=safe('.sddh/write.lock');
  const fd=fs.openSync(lock,'wx');
  try {fs.writeFileSync(fd,String(process.pid)); if(cmd==='init') init(arg); else verify(arg);}
  finally {fs.closeSync(fd);fs.unlinkSync(lock);}
}
try {main();} catch(e) {console.error('sddh: '+e.message);process.exitCode=2;}
