import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {domainTemplate,validateDomain,inspectDomain} from '../domain.mjs';
import {installSkills,skillNames} from '../skillpack.mjs';
import {contractDigest} from '../artifacts.mjs';
const base=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
function setup(){
 const cwd=fs.mkdtempSync(path.join(base,'tests/fixture-'));
 assert.equal(spawnSync('git',['init','-q'],{cwd}).status,0);
 const run=(...args)=>spawnSync(process.execPath,[path.join(base,'cli.mjs'),...args],{cwd,encoding:'utf8'});
 const ok=(...args)=>{const r=run(...args);assert.equal(r.status,0,r.stderr+r.stdout);return r;};
 ok('new','Expense total');
 const adapter={command:process.execPath,args:[path.join(base,'tests/fixture-agent.mjs'),'{promptFile}']};
 fs.writeFileSync(path.join(cwd,'.harness/config.json'),JSON.stringify({maxAttempts:3,agentTimeoutMs:10000,adapters:{fixture:adapter},routes:{}}));
 ok('switch','fixture','model-A');
 const plan=()=>{ok('run');ok('discuss','Reject negative inputs.');};
 return {cwd,run,ok,plan,state:()=>JSON.parse(fs.readFileSync(path.join(cwd,'.harness/state.json')))};
}
function business(){
 const d=domainTemplate();d.purpose='Sum expense values for personal accounting.';
 d.actors=[{id:'A-01',description:'Local caller'}];d.scope={in:['Sum nonnegative numeric inputs'],out:['Persistence, login and networking']};
 d.rules=[{id:'BR-01',statement:'Sum values and reject negative entries.',source:'Synthetic test request',actors:['A-01']}];
 d.decisions=[{id:'D-01',statement:'Reject negative inputs',source:'Synthetic explicit user answer',status:'confirmed'}];
 d.cases=[{id:'C-01',rules:['BR-01'],kinds:['happy','error','boundary'],given:'Two nonnegative values or one negative entry',when:'Caller requests total',then:'Return sum, empty returns zero, negative throws',criteria:['AC-01','AC-02'],checks:['sums']}];
 d.dimensions=d.dimensions.map(x=>({...x,status:['happy','error','boundary'].includes(x.id)?'covered':'na',rationale:'Pure synchronous function in this synthetic fixture; no external resources or lifecycle.'}));
 return d;
}
function save(f,d){const file=path.join(f.cwd,'.harness/domain-candidate.json');fs.writeFileSync(file,JSON.stringify(d));f.ok('domain','save',file);}
test('business gate blocks unresolved policy and permits mapped confirmed plan',()=>{
 const f=setup();f.plan();const d=business();d.questions=[{id:'Q-01',question:'Currency rounding?',blocking:true,resolution:'',source:''}];save(f,d);
 const result=f.run('approve');assert.equal(result.status,1);assert.match(result.stderr,/Unresolved question/);
 assert.equal(f.state().contractHash,undefined);
 d.questions[0].resolution='Integer-only fixture, no currency conversion';d.questions[0].source='Test scenario answer';save(f,d);
 f.ok('domain','check');f.ok('approve');f.ok('run');assert.equal(f.state().status,'PASS');
});
test('domain validation rejects absent dimensions, unknown references and unsourced decisions',()=>{
 const f=setup();const d=business();d.dimensions.pop();d.decisions[0].source='';save(f,d);
 const result=inspectDomain(f.cwd);assert.equal(result.ready,false);assert.ok(result.gaps.some(x=>x.includes('compatibility')));assert.ok(result.gaps.some(x=>x.includes('no source')));
 d.cases[0].rules=['missing'];assert.throws(()=>validateDomain(d),/Unknown rule/);
});
test('case mapping gaps cannot be hidden by a green task trace',()=>{
 const f=setup();f.plan();const d=business();d.cases[0].checks=['wrong-check'];save(f,d);
 assert.equal(f.run('domain','check').status,1);assert.equal(f.run('approve').status,1);
 d.cases[0].checks=['sums'];d.cases[0].criteria=[];save(f,d);assert.equal(f.run('approve').status,1);
});
test('domain is frozen with acceptance and deleting it cannot bypass the gate',()=>{
 const f=setup();f.plan();save(f,business());f.ok('approve');const frozen=contractDigest(f.cwd);
 assert.equal(f.run('domain','save',path.join(f.cwd,'.harness/domain-candidate.json')).status,1);
 fs.unlinkSync(path.join(f.cwd,'harness-spec/domain.json'));assert.notEqual(contractDigest(f.cwd),frozen);assert.equal(f.run('run').status,1);
 assert.match(f.state().history.at(-1).detail,/Domain record missing/);
});
test('new change preserves business records and demands impact reconciliation',()=>{
 const f=setup();f.plan();save(f,business());f.ok('approve');f.ok('run');f.ok('change','Support currencies');
 const context=JSON.parse(f.ok('context').stdout);assert.equal(context.domain.decisions[0].id,'D-01');assert.equal(context.domain.cases[0].id,'C-01');
 assert.equal(context.business.ready,false);assert.ok(context.business.gaps.some(x=>x.includes('change-review')));
});
test('context is read-only and exposes unconfirmed decisions in a fresh process',()=>{
 const f=setup();const d=business();d.decisions[0].status='proposed';save(f,d);
 const stateFile=path.join(f.cwd,'.harness/state.json'),before=fs.readFileSync(stateFile,'utf8');
 const context=JSON.parse(f.ok('context').stdout);assert.ok(context.business.gaps.some(x=>x.includes('Unconfirmed')));assert.equal(fs.readFileSync(stateFile,'utf8'),before);
});
test('skill install is idempotent, bridge works, and customized files are preserved',()=>{
 const f=setup();const result=installSkills(f.cwd);assert.equal(result.installed.length,8);assert.equal(installSkills(f.cwd).changedFiles,0);
 const bridge=path.join(f.cwd,'.agents/skills/teimmo-resume/scripts/teimmo.mjs');
 assert.ok(!fs.readFileSync(bridge,'utf8').includes(base));
 const probe=spawnSync(process.execPath,[bridge,'context'],{cwd:f.cwd,encoding:'utf8'});assert.equal(probe.status,0,probe.stderr);assert.equal(JSON.parse(probe.stdout).title,'Expense total');
 const file=path.join(f.cwd,'.agents/skills/teimmo-plan/SKILL.md');fs.appendFileSync(file,'\nPersonal rule');
 assert.throws(()=>installSkills(f.cwd),/Customized/);assert.match(fs.readFileSync(file,'utf8'),/Personal rule/);
 for(const name of skillNames)assert.ok(fs.existsSync(path.join(f.cwd,'.agents/skills',name,'SKILL.md')));
});
test('teammate checkout can relink identical skills without a local ownership manifest',()=>{
 const f=setup();installSkills(f.cwd);fs.unlinkSync(path.join(f.cwd,'.harness/skills.json'));
 const result=installSkills(f.cwd);assert.equal(result.changedFiles,0);
 assert.ok(fs.existsSync(path.join(f.cwd,'.harness/skills.json')));
});
test('business gate requires explicit opt-in for pre-v0.5 projects',()=>{
 const f=setup();assert.equal(inspectDomain(f.cwd).enabled,false);assert.equal(inspectDomain(f.cwd,null,true).ready,false);
 f.ok('domain','init');assert.equal(f.run('domain','check').status,1);
});
