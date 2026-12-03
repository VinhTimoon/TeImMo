import fs from 'node:fs';
import path from 'node:path';
import {assert,digest,relativeFile} from './artifacts.mjs';

export function validateEvidence(check) {
  assert(check.kind===undefined||['command','behavior'].includes(check.kind),'Unknown check kind');
  if(check.kind==='command') {assert(typeof check.purpose==='string'&&check.purpose.trim(),'Command check needs purpose');assert(check.evidence===undefined,'Generic command checks cannot declare behavioral evidence');return;}
  const e=check.evidence;
  assert(e&&['node-tap','json'].includes(e.format),'Check '+check.id+' needs structured evidence (node-tap/json); exit zero alone is not acceptance. Replan legacy checks.');
  assert(Array.isArray(e.tests)&&e.tests.length,'Evidence requires named tests: '+check.id);
  const ids=new Set(),names=new Set();
  for(const t of e.tests){
    assert(typeof t.id==='string'&&t.id&&!ids.has(t.id),'Duplicate/empty test ID');ids.add(t.id);
    assert(typeof t.name==='string'&&t.name&&!names.has(t.name),'Duplicate/empty test name');names.add(t.name);
    assert(Array.isArray(t.criteria)&&t.criteria.length&&t.criteria.every(x=>/^AC-\d+$/.test(x)),'Test criteria required');
    assert(t.cases===undefined||Array.isArray(t.cases)&&t.cases.every(x=>typeof x==='string'),'Test cases must be IDs');
  }
}
export function parseEvidence(check,text) {
  if(check.kind==='command')return {level:'command-only',tests:[],valid:true,gaps:[]};
  validateEvidence(check);
  let observed=[];
  const gaps=[];
  if(check.evidence.format==='json') {
    const entries=text.split(/\r?\n/).flatMap(line=>{try{const x=JSON.parse(line);return x.teimmoEvidence===1?[x]:[];}catch{return [];}});
    if(entries.length!==1||!Array.isArray(entries[0]?.tests))return {level:'unverified',valid:false,tests:[],gaps:['Expected exactly one teimmoEvidence:1 result']};
    observed=entries[0].tests;
  } else {
    // Deliberately supports flat node:test TAP. Nested suites require a JSON adapter.
    if(!/^TAP version 13\s*$/m.test(text))gaps.push('Missing TAP header');
    for(const line of text.split(/\r?\n/)) {
      const m=line.match(/^(not ok|ok) (\d+) - (.*?)(?:\s+#\s*(SKIP|TODO)\b.*)?$/i);
      if(m)observed.push({id:m[3],name:m[3],status:m[4]?'skipped':m[1]==='ok'?'passed':'failed'});
    }
    const count=text.match(/^# tests (\d+)\s*$/m),plan=text.match(/^1\.\.(\d+)\s*$/m);
    if(!count||!plan||Number(count[1])!==observed.length||Number(plan[1])!==observed.length)gaps.push('Incomplete or nested TAP; use flat tests or JSON adapter');
    for(const metric of ['fail','cancelled','skipped','todo'])if(Number(text.match(new RegExp('^# '+metric+' (\\d+)\\s*$','m'))?.[1]||0)>0)gaps.push('TAP '+metric+' is nonzero');
  }
  const seen=new Set();
  for(const t of observed){if(!t||typeof t.id!=='string'||seen.has(t.id)||!['passed','failed','skipped'].includes(t.status)){gaps.push('Malformed or duplicate test result');continue;}seen.add(t.id);if(t.status!=='passed')gaps.push('Test not passed: '+t.id);}
  if(!observed.length)gaps.push('Zero tests executed');
  const tests=check.evidence.tests.map(t=>{
    const key=check.evidence.format==='node-tap'?t.name:t.id;
    const result=observed.find(x=>x?.id===key);
    if(!result||result.status!=='passed')gaps.push('Required test not passed: '+t.id);
    return {...t,status:result?.status||'not-run'};
  });
  return {level:gaps.length?'unverified':'named-tests-executed',valid:gaps.length===0,tests,observedCount:observed.length,gaps,notice:'Execution evidence is not proof of assertion quality or complete business coverage.'};
}
export function environmentFingerprint(root,config={}) {
  const files=['package-lock.json','pnpm-lock.yaml','yarn.lock','uv.lock','poetry.lock','Cargo.lock','go.sum',...(config.evidenceInputs||[])];
  const entries=[...new Set(files)].sort().map(name=>{const file=relativeFile(root,name);return [name,fs.existsSync(file)?digest(fs.readFileSync(file)):null];});
  return digest(JSON.stringify({node:process.version,platform:process.platform,arch:process.arch,inputs:entries}));
}
export function evidenceFor(root,check,result){
  if(result.error||result.timedOut||result.code===null)return {valid:false,level:'unverified',tests:[],gaps:['Execution unavailable']};
  return parseEvidence(check,fs.readFileSync(path.join(root,result.stdout),'utf8'));
}
