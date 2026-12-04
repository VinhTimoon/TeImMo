import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {analyze} from '../artifacts.mjs';
import {parseResponse,ResponseProtocolError} from '../runtime.mjs';
import {domainTemplate} from '../domain.mjs';
const base=path.resolve(import.meta.dirname,'..');
function project(t,tail,maxAttempts=3){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'teimmo-plan-recovery-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 assert.equal(spawnSync('git',['init','-q'],{cwd:root}).status,0);
 const run=(...args)=>spawnSync(process.execPath,[path.join(base,'cli.mjs'),...args],{cwd:root,encoding:'utf8',timeout:30000});
 const ok=(...args)=>{const r=run(...args);assert.equal(r.status,0,r.stdout+r.stderr);return r;};
 ok('new','Planning recovery');
 const adapter=path.join(root,'.harness/adapter.mjs');
 fs.writeFileSync(adapter,fs.readFileSync(path.join(base,'tests/fixture-agent.mjs'),'utf8').replace('console.log(JSON.stringify(response));',tail));
 fs.writeFileSync(path.join(root,'.harness/config.json'),JSON.stringify({maxAttempts,stageFolders:true,agentTimeoutMs:10000,adapters:{fixture:{command:process.execPath,args:[adapter,'{promptFile}']}},routes:{}}));ok('switch','fixture');
 return {root,run,ok,state:()=>JSON.parse(fs.readFileSync(path.join(root,'.harness/state.json')))};
}
test('malformed JSON is diagnosed with its original syntax error and successful transport is retryable',t=>{
 assert.throws(()=>parseResponse('{"summary":"unescaped "quote"","files":[]}'),ResponseProtocolError);
 assert.throws(()=>parseResponse('{"status":"ERROR","error":"not logged in"}'),e=>!(e instanceof ResponseProtocolError));
 const f=project(t,`const marker='.harness/bad-once';if(stage==='discussion'&&!fs.existsSync(marker)){fs.writeFileSync(marker,'1');console.log('{"summary":"bad "quote""}');}else console.log(JSON.stringify(response));`);
 f.ok('run');assert.equal(f.state().status,'WAITING_INPUT');assert.equal(f.state().metrics.calls,2);assert.equal(f.state().history.filter(e=>e.status==='INVALID_RESPONSE').length,1);
 f.ok('discuss','Reject negative values');assert.equal(f.state().phase,'approval');
});
test('malformed responses stop after the bounded retry budget without applying artifacts',t=>{
 const f=project(t,`console.log('{bad json');`);assert.equal(f.run('run').status,1);assert.equal(f.state().metrics.calls,4);assert.equal(f.state().status,'BLOCKED');assert.equal(fs.existsSync(path.join(f.root,'harness-spec/brief.md')),false);
});
test('technical planning findings rerun the responsible stage before approval',t=>{
 const f=project(t,`if(stage==='analysis'&&!fs.existsSync('.harness/finding-once')){fs.writeFileSync('.harness/finding-once','1');response.approved=false;response.findings=['Technical design alignment'];response.replanStage='design';}console.log(JSON.stringify(response));`);
 f.ok('run');f.ok('discuss','Reject negative values');const s=f.state();assert.equal(s.phase,'approval');assert.equal(s.history.filter(e=>e.status==='PLANNING_REPAIR').length,1);assert.equal(s.history.filter(e=>e.stage==='design'&&e.status==='RECORDED').length,2);
});
test('repeated planning findings stop at a durable budget checkpoint',t=>{
 const f=project(t,`if(stage==='analysis'){response.approved=false;response.findings=['Technical alignment still unresolved'];response.replanStage='design';}console.log(JSON.stringify(response));`,2);
 f.ok('run');f.run('discuss','Reject negative values');assert.equal(f.state().status,'BUDGET_EXHAUSTED');assert.equal(f.state().phase,'design');assert.equal(f.state().history.filter(e=>e.status==='PLANNING_REPAIR').length,2);assert.equal(f.state().approvalReceipt,undefined);
});
test('planning correction never proceeds past an unanswered consequential question',t=>{
 const f=project(t,`if(stage==='analysis'){response.approved=false;response.findings=['Need cancellation policy'];response.replanStage='design';}console.log(JSON.stringify(response));`);
 f.ok('domain','init');const file=path.join(f.root,'harness-spec/domain.json'),domain=JSON.parse(fs.readFileSync(file));domain.questions=[{id:'Q-1',question:'Who may cancel?',blocking:true,resolution:'',source:''}];fs.writeFileSync(file,JSON.stringify(domain));
 f.ok('run');f.run('discuss','Reject negative values');assert.equal(f.state().status,'NEEDS_REPLAN');assert.equal(f.state().phase,'analysis');assert.equal(f.state().history.filter(e=>e.status==='PLANNING_REPAIR').length,0);
});
test('wrapper assertion files and relative helpers must be frozen and remain protected after approval',t=>{
 const f=project(t,'console.log(JSON.stringify(response));');f.ok('run');f.ok('discuss','Reject negative values');
 const checksFile=path.join(f.root,'harness-spec/checks.json'),checks=JSON.parse(fs.readFileSync(checksFile));
 fs.writeFileSync(path.join(f.root,'tests/runner.py'),'import subprocess, sys\nsys.exit(subprocess.call(["node","--test","--test-reporter=tap","tests/acceptance.mjs"]))\n');
 checks[0].argv=['python','-B','tests/runner.py'];checks[0].files=['tests/runner.py'];fs.writeFileSync(checksFile,JSON.stringify(checks));assert.throws(()=>analyze(f.root),/Unfrozen test dependency: tests\/acceptance.mjs/);
 checks[0].files.push('tests/acceptance.mjs');fs.appendFileSync(path.join(f.root,'tests/acceptance.mjs'),"\nimport './helper.mjs';");fs.writeFileSync(path.join(f.root,'tests/helper.mjs'),'export const helper=1;');fs.writeFileSync(checksFile,JSON.stringify(checks));assert.throws(()=>analyze(f.root),/Unfrozen test dependency: tests\/helper.mjs/);
 checks[0].files.push('tests/helper.mjs');fs.writeFileSync(checksFile,JSON.stringify(checks));analyze(f.root);f.ok('approve');fs.appendFileSync(path.join(f.root,'tests/helper.mjs'),'\n// changed');assert.notEqual(f.run('run').status,0);assert.notEqual(f.state().status,'PASS');
});

function business(){
 const d=domainTemplate();d.purpose='Synthetic expense calculation';d.actors=[{id:'caller',description:'Local caller'}];d.scope={in:['Sum values and reject negatives'],out:['Networking and persistence']};
 d.rules=[{id:'R1',statement:'Sum values and reject negative values',source:'Synthetic requester',actors:['caller']}];
 d.decisions=[{id:'D1',statement:'Reject negatives',source:'Synthetic requester',status:'confirmed'}];
 d.cases=[{id:'C-01',rules:['R1'],kinds:['happy','error','boundary'],given:'Numeric inputs',when:'Sum requested',then:'Sum or reject negatives',criteria:['AC-01','AC-02'],checks:['sums']}];
 d.dimensions=d.dimensions.map(x=>({...x,status:['happy','error','boundary'].includes(x.id)?'covered':'na',rationale:'Synthetic pure function without external resources'}));return d;
}
function saveDomain(f,d){const file=path.join(f.root,'.harness/domain-candidate.json');fs.writeFileSync(file,JSON.stringify(d));f.ok('domain','save',file);}
test('deterministic business mapping gaps feed back to analysis before approval without supervisor edits',t=>{
 const f=project(t,`if(stage==='analysis'&&prompt.includes('Deterministic business gate:')){response.domain=JSON.parse(fs.readFileSync('harness-spec/domain.json'));response.domain.cases[0].kinds.push('performance');}console.log(JSON.stringify(response));`);
 f.ok('run');const d=business();d.dimensions.find(x=>x.id==='performance').status='covered';saveDomain(f,d);f.ok('discuss','Reject negative values');
 const s=f.state();assert.equal(s.phase,'approval');assert.equal(s.history.filter(e=>e.status==='PLANNING_REPAIR').length,1);assert.equal(s.history.filter(e=>e.stage==='analysis'&&e.status==='RUNNING').length,2);f.ok('domain','check');
});
test('approved model response cannot advance an unanswered business question to approval',t=>{
 const f=project(t,'console.log(JSON.stringify(response));');f.ok('run');const d=business();d.questions=[{id:'Q1',question:'What rounding policy?',blocking:true,resolution:'',source:''}];saveDomain(f,d);
 assert.equal(f.run('discuss','Reject negative values').status,1);assert.equal(f.state().phase,'analysis');assert.equal(f.state().status,'NEEDS_REPLAN');assert.equal(f.state().history.filter(e=>e.status==='PLANNING_REPAIR').length,0);assert.equal(f.state().approvalReceipt,undefined);
});
function timeoutProject(t,enabled){
 const f=project(t,`if(stage==='implementation')response.files.find(x=>x.path==='product.mjs').content='export function total(){while(true){}}';console.log(JSON.stringify(response));`);
 f.ok('run');f.ok('discuss','Reject negative values');
 const configFile=path.join(f.root,'.harness/config.json'),cfg=JSON.parse(fs.readFileSync(configFile));cfg.repairTestTimeouts=enabled;fs.writeFileSync(configFile,JSON.stringify(cfg));
 const file=path.join(f.root,'harness-spec/checks.json'),checks=JSON.parse(fs.readFileSync(file));checks[0].timeoutMs=1000;fs.writeFileSync(file,JSON.stringify(checks));f.ok('approve');return f;
}
test('bounded test timeout becomes real failure evidence and repairs a hanging product without changing frozen tests',t=>{
 const f=timeoutProject(t,true);const frozen=fs.readFileSync(path.join(f.root,'tests/acceptance.mjs'),'utf8');f.ok('run');
 const s=f.state();assert.equal(s.status,'PASS');assert.ok(s.history.some(e=>e.stage==='verification'&&e.status==='FAIL'&&e.detail.includes('"timedOut":true')));assert.ok(s.history.some(e=>e.stage==='repair'&&e.status==='RUNNING'));assert.ok(s.checks.every(c=>c.code===0&&c.evidence.valid));assert.equal(fs.readFileSync(path.join(f.root,'tests/acceptance.mjs'),'utf8'),frozen);
 const repair=fs.readdirSync(path.join(f.root,'.harness/calls/repair')).find(x=>x.startsWith('repair-')&&x.endsWith('.prompt.txt'));assert.match(fs.readFileSync(path.join(f.root,'.harness/calls/repair',repair),'utf8'),/EXECUTION.*"timedOut":true/);
});
test('legacy timeout policy still blocks instead of silently enabling repair',t=>{
 const f=timeoutProject(t,false);assert.equal(f.run('run').status,1);assert.equal(f.state().status,'BLOCKED');assert.equal(f.state().history.filter(e=>e.stage==='repair'&&e.status==='RUNNING').length,0);
});
test('execution infrastructure errors remain blocked when timeout repair is enabled',t=>{
 const f=project(t,'console.log(JSON.stringify(response));');f.ok('run');f.ok('discuss','Reject negative values');
 const configFile=path.join(f.root,'.harness/config.json'),cfg=JSON.parse(fs.readFileSync(configFile));cfg.repairTestTimeouts=true;fs.writeFileSync(configFile,JSON.stringify(cfg));
 const file=path.join(f.root,'harness-spec/checks.json'),checks=JSON.parse(fs.readFileSync(file));checks[0].argv=['teimmo-missing-command-unequivocal'];fs.writeFileSync(file,JSON.stringify(checks));assert.equal(f.run('approve').status,1);assert.equal(f.state().status,'BLOCKED');assert.equal(f.state().history.filter(e=>e.stage==='repair'&&e.status==='RUNNING').length,0);
});
