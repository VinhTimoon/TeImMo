import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync,spawn} from 'node:child_process';
import {parseEvidence} from '../evidence.mjs';
import {buildContext,readSource} from '../context.mjs';
import {classifyFailure,execute} from '../runtime.mjs';
const base=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const spec={id:'check',evidence:{format:'node-tap',tests:[{id:'sum',name:'sum',criteria:['AC-01']}]}};
const tap=(status='ok',suffix='')=>`TAP version 13\n# Subtest: sum\n${status} 1 - sum${suffix}\n1..1\n# tests 1\n# pass 1\n# fail 0\n# cancelled 0\n# skipped 0\n# todo 0\n`;
function project(){
 const cwd=fs.mkdtempSync(path.join(base,'tests/fixture-'));
 assert.equal(spawnSync('git',['init','-q'],{cwd}).status,0);
 const cli=(...args)=>spawnSync(process.execPath,[path.join(base,'cli.mjs'),...args],{cwd,encoding:'utf8',timeout:30000});
 const ok=(...args)=>{const r=cli(...args);assert.equal(r.status,0,r.stderr+'\n'+r.stdout);return r;};
 const file=(name)=>path.join(cwd,name);
 const state=()=>JSON.parse(fs.readFileSync(file('.harness/state.json')));
 ok('new','Adversarial upgrade fixture');
 const cfg={maxAttempts:5,agentTimeoutMs:10000,adapters:{fixture:{command:process.execPath,args:[file('.harness/adapter.mjs'),'{promptFile}']}},routes:{}};
 const configure=()=>fs.writeFileSync(file('.harness/config.json'),JSON.stringify(cfg));
 const adapter=(transform=s=>s)=>fs.writeFileSync(file('.harness/adapter.mjs'),transform(fs.readFileSync(path.join(base,'tests/fixture-agent.mjs'),'utf8')));
 adapter();configure();ok('switch','fixture');
 const plan=()=>{ok('run');ok('discuss','Reject negative amounts.');};
 return {cwd,file,cli,ok,state,cfg,configure,adapter,plan};
}

test('long recheck exposes RUNNING while check executes instead of retaining prior PAUSED status',async t=>{
 const f=project();f.plan();
 const checks=JSON.parse(fs.readFileSync(f.file('harness-spec/checks.json')));
 fs.writeFileSync(f.file('slow-runner.mjs'),"import fs from 'node:fs';import {spawnSync} from 'node:child_process';fs.writeFileSync('.harness/check-active','yes');await new Promise(r=>setTimeout(r,1200));const r=spawnSync(process.execPath,process.argv.slice(2),{stdio:'inherit'});process.exitCode=r.status??1;");
 checks[0].argv=[process.execPath,'slow-runner.mjs',...checks[0].argv.slice(1)];checks[0].files.push('slow-runner.mjs');fs.writeFileSync(f.file('harness-spec/checks.json'),JSON.stringify(checks));
 f.ok('approve');f.ok('run');const previous=f.state();previous.status='PAUSED';fs.writeFileSync(f.file('.harness/state.json'),JSON.stringify(previous));fs.unlinkSync(f.file('.harness/check-active'));
 const child=spawn(process.execPath,[path.join(base,'cli.mjs'),'recheck'],{cwd:f.cwd});let output='';child.stdout.on('data',b=>output+=b);child.stderr.on('data',b=>output+=b);
 t.after(()=>{if(child.exitCode===null)child.kill();});
 const done=new Promise((resolve,reject)=>{child.on('error',reject);child.on('close',resolve);});
 const deadline=Date.now()+10000;
 while(!fs.existsSync(f.file('.harness/check-active'))&&Date.now()<deadline)await new Promise(r=>setTimeout(r,25));
 assert.ok(fs.existsSync(f.file('.harness/check-active')),output);
 const view=JSON.parse(f.ok('status').stdout);assert.equal(view.phase,'verification');assert.equal(view.status,'RUNNING');assert.ok(fs.existsSync(f.file('.harness/lock')));
 assert.equal(await done,0,output);assert.equal(f.state().phase,'complete');assert.equal(f.state().status,'PASS');
});
test('structured evidence rejects zero tests, skipped, failed, missing and duplicate IDs',()=>{
 assert.equal(parseEvidence(spec,'success').valid,false);
 assert.equal(parseEvidence(spec,tap()).valid,true);
 assert.equal(parseEvidence(spec,tap('ok',' # SKIP unavailable')).valid,false);
 assert.equal(parseEvidence(spec,tap('not ok')).valid,false);
 assert.equal(parseEvidence(spec,tap().replace(' - sum',' - other')).valid,false);
 assert.equal(parseEvidence(spec,tap()+'ok 2 - sum\n').valid,false);
 const json={...spec,evidence:{...spec.evidence,format:'json'}};
 assert.equal(parseEvidence(json,JSON.stringify({teimmoEvidence:1,tests:[{id:'sum',status:'skipped'}]})).valid,false);
 assert.equal(parseEvidence(json,JSON.stringify({teimmoEvidence:1,tests:[{id:'sum',status:'passed'},{id:'sum',status:'passed'}]})).valid,false);
});

test('additive regression checks preserve frozen multi-file test helpers',()=>{
 const f=project();f.ok('replan');
 fs.appendFileSync(f.file('harness-spec/conversation.md'),'\n[regressions]\n');f.plan();
 const name='tests/helper.mjs';fs.writeFileSync(f.file(name),'export const marker=1;');
 const checkfile=f.file('harness-spec/checks.json');const checks=JSON.parse(fs.readFileSync(checkfile));checks[0].files.push(name);fs.writeFileSync(checkfile,JSON.stringify(checks));
 f.ok('approve');f.ok('run');assert.equal(f.state().status,'PASS');
 assert.deepEqual(f.state().regressionChecks[0].files,['tests/regression.mjs',name]);
 assert.equal(fs.readFileSync(f.file(name),'utf8'),'export const marker=1;');
});

test('adopt-plan validates authored artifacts without bypassing analysis and approval',()=>{
 const f=project();assert.equal(f.cli('adopt-plan').status,1);f.plan();assert.equal(f.cli('adopt-plan').status,1);
 f.ok('replan');f.ok('adopt-plan');assert.equal(f.state().phase,'analysis');assert.equal(f.cli('approve').status,1);
 f.ok('run');assert.equal(f.state().phase,'approval');f.ok('approve');assert.equal(f.cli('adopt-plan').status,1);
});

test('task context prioritizes its acceptance entrypoint and fixtures',()=>{
 const f=project();f.cfg.executionMode='tasks';f.cfg.maxCallsPerRun=1;f.configure();
 // Planning requires more than one provider call, so grant a planning budget first.
 f.cfg.maxCallsPerRun=30;f.configure();f.plan();f.ok('approve');
 f.cfg.maxCallsPerRun=1;f.configure();f.cli('run');
 const manifest=JSON.parse(fs.readFileSync(f.file('.harness/context-manifest.json')));
 assert.ok(manifest.focus.includes('tests/acceptance.mjs'));
 assert.equal(manifest.entries.find(e=>e.path==='tests/acceptance.mjs').status,'included');
 f.cfg.maxCallsPerRun=30;f.configure();f.ok('run');
 const integrated=JSON.parse(fs.readFileSync(f.file('.harness/context-manifest.json')));
 assert.ok(integrated.focus.includes('tests/acceptance.mjs'));assert.ok(integrated.focus.includes('product.mjs'));
});

test('requested source survives a call-budget checkpoint and model switch',()=>{
 const f=project();f.plan();f.ok('approve');
 f.adapter(s=>s.replace("if(stage==='implementation')add('product.mjs','export const total = values => 0;');", "if(stage==='implementation'){if(!prompt.includes('REQUESTED SOURCE RANGES'))response.contextRequests=[{path:'tests/acceptance.mjs',startLine:1,count:10}];else add('product.mjs','export const total = values => 0;');}"));
 f.cfg.maxCallsPerRun=1;f.configure();assert.equal(f.cli('run').status,1);
 assert.equal(f.state().status,'BUDGET_EXHAUSTED');assert.ok(f.state().contextCarry.text.includes('REQUESTED SOURCE RANGES'));
 f.ok('switch','fixture','second-model');f.cfg.maxCallsPerRun=30;f.configure();f.ok('run');
 assert.equal(f.state().status,'PASS');assert.equal(f.state().contextCarry,undefined);
 assert.equal(f.state().history.filter(e=>e.status==='CONTEXT_LOADED').length,1);
});

test('approved new files return explicit absence without discarding other source requests',()=>{
 const f=project();f.cfg.executionMode='tasks';f.configure();f.plan();f.ok('approve');
 f.adapter(s=>s.replace("if(stage==='implementation')add('product.mjs','export const total = values => 0;');", "if(stage==='implementation'){if(!prompt.includes('REQUESTED SOURCE RANGES'))response.contextRequests=[{path:'product.mjs',startLine:1,count:10},{path:'tests/acceptance.mjs',startLine:1,count:10}];else {if(!prompt.includes('not-created'))throw new Error('Missing absence record');add('product.mjs','export const total = values => 0;');}}"));
 f.cfg.maxCallsPerRun=2;f.configure();f.cli('run');assert.ok(fs.existsSync(f.file('product.mjs')));
 assert.equal(f.state().history.filter(e=>e.status==='INVALID_RESPONSE').length,0);
});

test('greenfield planning receives explicit absence for future product source and still writes acceptance tests',()=>{
 const f=project();
 f.adapter(s=>s.replace("console.log(JSON.stringify(response));", "if(stage==='tasks'&&!prompt.includes('REQUESTED SOURCE RANGES')){response.files=[];response.contextRequests=[{path:'src/server.mjs',startLine:1,count:30}];}console.log(JSON.stringify(response));"));
 f.plan();assert.equal(f.state().phase,'approval');assert.equal(f.state().history.filter(e=>e.status==='CONTEXT_LOADED').length,1);assert.equal(f.state().history.filter(e=>e.status==='INVALID_RESPONSE').length,0);assert.equal(fs.existsSync(f.file('tests/acceptance.mjs')),true);assert.equal(fs.existsSync(f.file('src/server.mjs')),false);
 assert.throws(()=>readSource(f.cwd,'.env',1,10,{allowAbsent:true}),/excluded/);
 assert.throws(()=>readSource(f.cwd,'../outside.mjs',1,10,{allowAbsent:true}));
});

test('large focused source is included within the shared context budget',()=>{
 const f=project();fs.writeFileSync(f.file('large.mjs'),'x'.repeat(45000));
 const view=buildContext(f.cwd,{focus:['large.mjs'],focusChunk:60000,budget:70000});
 assert.equal(view.manifest.entries.find(e=>e.path==='large.mjs').status,'included');
 assert.equal(view.manifest.entries.find(e=>e.path==='large.mjs').totalLines,1);
 assert.ok(view.manifest.entries.reduce((n,e)=>n+(e.includedCharacters||0),0)<=70000);
});
test('original false-acceptance class: zero exit and always-approving reviewers is BLOCKED',()=>{
 const f=project();f.plan();
 fs.writeFileSync(f.file('tests/acceptance.mjs'),"console.log('no assertions');");
 const r=f.cli('approve');assert.equal(r.status,1);assert.equal(f.state().status,'BLOCKED');
 assert.equal(f.state().checks[0].code,0);assert.equal(f.state().checks[0].evidence.valid,false);
 assert.equal(f.state().phase,'approval');
});
test('legacy checks and generic commands cannot impersonate behavioral evidence',()=>{
 const f=project();f.plan();const filename=f.file('harness-spec/checks.json');
 const checks=JSON.parse(fs.readFileSync(filename));delete checks[0].evidence;fs.writeFileSync(filename,JSON.stringify(checks));
 assert.match(f.cli('approve').stderr,/structured evidence/);
 checks[0].kind='command';checks[0].purpose='A build only';fs.writeFileSync(filename,JSON.stringify(checks));
 assert.match(f.cli('approve').stderr,/named test mapping|Task checks do not cover/);
 checks[0].evidence={format:'json',tests:[{id:'fake',name:'fake',criteria:['AC-01','AC-02']}]};
 fs.writeFileSync(filename,JSON.stringify(checks));assert.match(f.cli('approve').stderr,/cannot declare behavioral evidence/);
});
test('inherited checks execute across three revisions and edited old tests block approval',()=>{
 const f=project();f.plan();f.ok('approve');f.ok('run');
 for(let i=2;i<=3;i++){
   f.ok('change','Revision '+i);f.adapter(s=>s.replaceAll('acceptance.mjs','acceptance-'+i+'.mjs'));
   f.plan();f.ok('approve');f.ok('run');
   assert.equal(f.state().checks.filter(c=>c.inherited).length,i-1);
 }
 f.ok('change','Revision 4');f.adapter(s=>s.replaceAll('acceptance.mjs','acceptance-4.mjs'));f.plan();
 fs.appendFileSync(f.file('tests/acceptance.mjs'),'\n// silently weakened');
 assert.match(f.cli('approve').stderr,/Inherited acceptance file changed/);
});
test('explicit retirement records rationale, freezes on approve, and cannot happen during implementation',()=>{
 const f=project();f.plan();f.ok('approve');f.ok('run');f.ok('change','Replace behavior');
 const items=JSON.parse(f.ok('obligations').stdout);assert.equal(items.length,1);
 assert.equal(f.cli('obligations','retire',items[0].id).status,1);
 f.ok('obligations','retire',items[0].id,'Explicit fixture decision to replace old semantics');
 f.adapter(s=>s.replaceAll('acceptance.mjs','second.mjs'));f.plan();f.ok('approve');
 assert.equal(f.cli('obligations','retire',items[0].id,'later').status,1);
 const registry=JSON.parse(fs.readFileSync(f.file('harness-spec/obligations.json')));
 assert.equal(registry.items[0].retirement.identityVerified,false);
});
test('task cursor survives budget stop and model handoff without rerunning accepted task',()=>{
 const f=project();f.cfg.executionMode='tasks';f.cfg.maxAttempts=2;f.configure();f.plan();f.ok('approve');
 assert.equal(f.cli('run').status,1);assert.equal(f.state().taskRuns[0].status,'accepted');assert.equal(f.state().taskRuns[1].status,'pending');
 f.ok('switch','fixture','replacement-model');f.ok('run');
 assert.deepEqual(f.state().taskRuns.map(t=>t.status),['accepted','accepted']);
 assert.equal(f.state().history.filter(e=>e.stage==='task'&&e.detail==='T-01').length,1);
 assert.equal(f.state().status,'PASS');
});
test('task boundaries reject unrelated writes before applying any file',()=>{
 const f=project();f.cfg.executionMode='tasks';f.configure();f.plan();f.ok('approve');
 f.adapter(s=>s.replace("if(stage==='implementation')add('product.mjs'","if(stage==='implementation')add('unrelated.mjs'"));
 assert.equal(f.cli('run').status,1);assert.match(f.state().history.at(-1).detail,/task boundary/);
 assert.equal(fs.existsSync(f.file('unrelated.mjs')),false);
});
test('context covers unfamiliar text extensions, nested instructions and explicit partial ranges',()=>{
 const f=project();fs.mkdirSync(f.file('src'));
 fs.writeFileSync(f.file('src/AGENTS.md'),'Use the existing domain boundary.');
 fs.writeFileSync(f.file('src/widget.vue'),'head\n'+('x'.repeat(100)+'\n').repeat(250)+'TAIL');
 fs.writeFileSync(f.file('schema.sql'),'SELECT 1;');fs.writeFileSync(f.file('.env'),'SECRET_SHOULD_NOT_APPEAR');
 const result=buildContext(f.cwd,{focus:['src/widget.vue']});
 assert.ok(result.manifest.entries.some(e=>e.path==='src/widget.vue'&&e.status==='partial'));
 assert.match(result.text,/SCOPED INSTRUCTIONS src\/AGENTS.md/);assert.match(result.text,/SELECT 1/);
 assert.ok(!result.text.includes('SECRET_SHOULD_NOT_APPEAR'));
 assert.match(readSource(f.cwd,'src/widget.vue',250,4).content,/TAIL/);
 assert.throws(()=>readSource(f.cwd,'.env'),/excluded/);assert.throws(()=>readSource(f.cwd,'../outside'),/Git-visible|Invalid path segment/);
});
test('per-run call budget stops durably and does not pretend completion',()=>{
 const f=project();f.cfg.maxCallsPerRun=1;f.configure();f.ok('run');
 const r=f.cli('discuss','Reject negatives');assert.equal(r.status,1);
 assert.equal(f.state().status,'BUDGET_EXHAUSTED');assert.notEqual(f.state().phase,'complete');
});
test('environment input changes invalidate completed evidence',()=>{
 const f=project();f.cfg.evidenceInputs=['.harness/environment-marker'];f.configure();
 fs.writeFileSync(f.file('.harness/environment-marker'),'db-fixture-A');f.plan();f.ok('approve');f.ok('run');
 fs.writeFileSync(f.file('.harness/environment-marker'),'db-fixture-B');
 assert.equal(JSON.parse(f.ok('status').stdout).status,'STALE');
 assert.equal(JSON.parse(f.ok('context').stdout).status,'STALE');
 fs.writeFileSync(f.file('.harness/lock'),String(process.pid));
 assert.equal(JSON.parse(f.ok('status').stdout).status,'STALE');fs.unlinkSync(f.file('.harness/lock'));
 f.ok('run');assert.equal(f.state().status,'PASS');
});
test('accepted task boundary stores next executable phase even when process stops before next call',()=>{
 const f=project();f.cfg.executionMode='tasks';f.configure();f.plan();f.ok('approve');f.cfg.maxCallsPerRun=4;f.configure();
 const r=f.cli('run');assert.equal(r.status,1);
 assert.equal(f.state().taskRuns[0].status,'accepted');assert.equal(f.state().phase,'implementation');
 f.cfg.maxCallsPerRun=12;f.configure();f.ok('run');assert.equal(f.state().status,'PASS');
});
test('replan of accepted revision preserves frozen checks as obligations',()=>{
 const f=project();f.plan();f.ok('approve');f.ok('run');f.ok('replan');
 const items=JSON.parse(f.ok('obligations').stdout);assert.equal(items.length,1);assert.equal(items[0].status,'active');
 assert.equal(f.state().approvalReceipt,null);
});

test('replan of a blocked approved revision retains original acceptance obligations',()=>{
 const f=project();f.plan();f.ok('approve');
 const state=f.state();state.phase='verification';state.status='BLOCKED';fs.writeFileSync(f.file('.harness/state.json'),JSON.stringify(state));
 f.ok('replan');const items=JSON.parse(f.ok('obligations').stdout);
 assert.equal(items.length,1);assert.equal(items[0].status,'active');assert.equal(f.state().phase,'discussion');
 assert.equal(fs.readdirSync(f.file('.harness/replans')).length,1);
});
test('provider failures distinguish authentication, environment, timeout and quota',()=>{
 assert.equal(classifyFailure({},'You are not logged into Antigravity.'),'authentication');
 assert.equal(classifyFailure({},'Could not find home directory'),'environment');
 assert.equal(classifyFailure({timedOut:true},''),'timeout');
 assert.equal(classifyFailure({},'429 rate limit'),'quota');
});
test('Python unittest adapter emits real passed, skipped and failing subtest results',async()=>{
 const f=project();fs.mkdirSync(f.file('pytests'));
 fs.writeFileSync(f.file('pytests/test_cases.py'),`import unittest\nclass Cases(unittest.TestCase):\n def test_pass(self): self.assertEqual(2+3,5)\n @unittest.skip('unsupported')\n def test_skip(self): pass\n def test_sub(self):\n  with self.subTest(value=1): self.assertEqual(1,2)\n`);
 const r=await execute(['python','-B',path.join(base,'runners/unittest_evidence.py'),'pytests'],10000,f.file('.harness/python.log'),f.cwd);
 assert.equal(r.code,1);const output=JSON.parse(fs.readFileSync(f.file(r.stdout),'utf8'));
 assert.deepEqual(output.tests.map(t=>t.status).sort(),['failed','passed','skipped']);
 assert.equal(fs.existsSync(f.file('pytests/__pycache__')),false);
});
test('context request uses read-only source ranges then resumes the same implementation stage',()=>{
 const f=project();fs.writeFileSync(f.file('helper.sql'),'SELECT 42;');
 f.adapter(s=>s.replace("console.log(JSON.stringify(response));",`if(stage==='implementation'&&!prompt.includes('REQUESTED SOURCE RANGES')){response.files=[];response.contextRequests=[{path:'helper.sql',startLine:1,count:10}];}\nconsole.log(JSON.stringify(response));`));
 f.plan();f.ok('approve');f.ok('run');
 assert.equal(f.state().status,'PASS');assert.ok(f.state().history.some(e=>e.stage==='implementation'&&e.status==='CONTEXT_LOADED'));
});
test('task cannot claim criteria with unrelated checks',()=>{
 const f=project();f.plan();const checksPath=f.file('harness-spec/checks.json');
 const checks=JSON.parse(fs.readFileSync(checksPath));checks[0].evidence.tests[0].criteria=['AC-01'];
 fs.writeFileSync(checksPath,JSON.stringify(checks));assert.match(f.cli('approve').stderr,/Task checks do not cover/);
});
