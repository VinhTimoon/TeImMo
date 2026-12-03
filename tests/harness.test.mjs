import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {analyze,applyFiles,recoverWrites,relativeFile,digest} from '../artifacts.mjs';
import {agentCommand,parseResponse,execute,invocation} from '../runtime.mjs';
const base=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
function fixture(idea='Expense tool') {
 const cwd=fs.mkdtempSync(path.join(base,'tests','fixture-'));
 assert.equal(spawnSync('git',['init','-q'],{cwd}).status,0);
 const run=(...args)=>spawnSync(process.execPath,[path.join(base,'cli.mjs'),...args],{cwd,encoding:'utf8'});
 const ok=(...args)=>{const result=run(...args);assert.equal(result.status,0,result.stderr+'\n'+result.stdout);return result;};
 const state=()=>JSON.parse(fs.readFileSync(path.join(cwd,'.harness/state.json'),'utf8'));
 ok('new',idea);
 const custom={command:process.execPath,args:[path.join(base,'tests/fixture-agent.mjs'),'{promptFile}']};
 fs.writeFileSync(path.join(cwd,'.harness/config.json'),JSON.stringify({maxAttempts:3,agentTimeoutMs:10000,adapters:{fixture:custom,other:custom},routes:{}}));
 ok('switch','fixture','model-A');
 const plan=()=>{ok('run');assert.equal(state().status,'WAITING_INPUT');ok('discuss','Reject negative amounts.');assert.equal(state().phase,'approval');};
 return {cwd,run,ok,state,plan};
}
test('native adapters preserve prompt and model argv',()=>{
 for(const agent of ['claude','codex','gemini','antigravity','opencode']){
  const args=agentCommand(agent,'model-X','prompt $x with spaces');
  assert.ok(args.includes('model-X'));assert.ok(args.includes('prompt $x with spaces'));
 }
});
test('provider JSON envelopes and streamed text parsing',()=>{
 const result={summary:'ok',files:[]};
 assert.deepEqual(parseResponse(JSON.stringify({result:JSON.stringify(result)})),result);
 assert.deepEqual(parseResponse(JSON.stringify({response:JSON.stringify(result)})),result);
 assert.deepEqual(parseResponse(JSON.stringify({type:'text',part:{text:JSON.stringify(result)}})),result);
 assert.throws(()=>parseResponse('banner\nnonsense'));
});
test('Antigravity completed stream required; errors and partial envelopes cannot pass',()=>{
 const payload={summary:'ok',files:[]};
 const result={event:'result',result:{status:'SUCCESS',response:JSON.stringify(payload)}};
 assert.deepEqual(parseResponse(JSON.stringify({event:'message',text:'intermediate'})+'\n'+JSON.stringify(result)),payload);
 for(const status of ['ERROR','WAITING','RUNNING','CANCELED','INTERRUPTED','INVALID']) {
  assert.throws(()=>parseResponse(JSON.stringify({...result.result,status})),/did not complete/);
 }
 assert.throws(()=>parseResponse(JSON.stringify({is_error:true,result:JSON.stringify(payload)})),/reported an error/);
 assert.throws(()=>parseResponse(JSON.stringify(result)+'\n'+JSON.stringify(result)),/exactly one/);
 assert.throws(()=>parseResponse('null'),/object/);
});
test('large Antigravity prompts use stdin and session permissions block mutating tools',()=>{
 const prompt='A'.repeat(120000)+' {promptFile}';
 const call=invocation({agent:'antigravity',model:'model-B'},prompt,{executables:{antigravity:'C:/test path/agy.exe'}},'task.txt','answer.json');
 assert.equal(call.argv[0],'C:/test path/agy.exe');
 assert.ok(call.argv.includes('stream-json'));assert.ok(!call.argv.includes('-p'));
 assert.equal(JSON.parse(call.input).message.content,prompt);
 const settings=JSON.parse(call.argv[call.argv.indexOf('--settings')+1]);
 assert.ok(settings.permissions.deny.includes('write_file(*)'));
 assert.ok(settings.permissions.deny.includes('command(*)'));
 const custom=invocation({agent:'custom',model:'m'},prompt,{adapters:{custom:{command:'node',args:['--file={promptFile}','--model={model}']}}},'task file.txt','out');
 assert.deepEqual(custom.argv,['node','--file=task file.txt','--model=m']);
});
test('status remains readable while another process owns the lock',()=>{
 const f=fixture();const filename=path.join(f.cwd,'.harness/lock');
 fs.writeFileSync(filename,String(process.pid));
 const result=JSON.parse(f.ok('status').stdout);assert.equal(result.lockOwner,String(process.pid));
 assert.equal(fs.readFileSync(filename,'utf8'),String(process.pid));
 assert.equal(f.run('switch','codex').status,1);
});
test('repair route is selectable and invalid non-agent stages are rejected',()=>{
 const f=fixture();f.plan();f.ok('approve');f.ok('route','repair','other','model-B');
 assert.equal(f.run('route','complete','other').status,1);
 f.ok('run');assert.equal(f.state().status,'PASS');
 assert.ok(f.state().history.some(event=>event.stage==='repair'&&event.agent==='other'&&event.model==='model-B'));
 const routed=JSON.parse(f.ok('status').stdout);assert.equal(routed.routing.overrides.repair.agent,'other');
 f.ok('route','repair','default');
 assert.equal(JSON.parse(f.ok('status').stdout).routing.overrides.repair,undefined);
});
test('changed source at review checkpoint reruns tests instead of accepting stale evidence',()=>{
 const f=fixture();f.plan();f.ok('approve');f.ok('run');
 const state=f.state();state.phase='review-quality';state.status='PAUSED';
 fs.writeFileSync(path.join(f.cwd,'.harness/state.json'),JSON.stringify(state));
 fs.writeFileSync(path.join(f.cwd,'product.mjs'),'export const total=values=>0;');
 const before=state.history.length;f.ok('run');
 const history=f.state().history.slice(before);
 assert.ok(history.some(e=>e.stage==='verification'&&e.status==='STALE'));
 assert.ok(history.some(e=>e.stage==='verification'&&e.status==='FAIL'));
 assert.equal(f.state().status,'PASS');
});
test('repeated review rejection without source progress stops the loop',()=>{
 const f=fixture('Expense tool [review-reject-always]');f.plan();f.ok('approve');
 const filename=path.join(f.cwd,'.harness/config.json'),cfg=JSON.parse(fs.readFileSync(filename));
 cfg.maxAttempts=6;fs.writeFileSync(filename,JSON.stringify(cfg));
 assert.equal(f.run('run').status,1);assert.equal(f.state().status,'NO_PROGRESS');
});
test('doctor reports missing executable without claiming an authentication check',()=>{
 const f=fixture(),filename=path.join(f.cwd,'.harness/config.json'),cfg=JSON.parse(fs.readFileSync(filename));
 cfg.executables={antigravity:'nonexistent-agy-90210'};fs.writeFileSync(filename,JSON.stringify(cfg));
 const result=f.run('doctor','antigravity');assert.equal(result.status,1);
 const [probe]=JSON.parse(result.stdout);assert.equal(probe.available,false);assert.equal(probe.authentication,'NOT_CHECKED');
});
test('end to end discussion, baseline, repair, stage routing and two reviews',()=>{
 const f=fixture();f.plan();
 const before=f.state().history.length;
 f.ok('analyze');assert.deepEqual(f.state().taskOrder,['T-01','T-02']);
 f.ok('approve');assert.ok(f.state().history.some(e=>e.stage==='baseline'&&e.status==='FAIL'));
 f.ok('route','review','other','model-B');
 f.ok('run');
 const state=f.state();assert.equal(state.status,'PASS');
 assert.ok(state.history.some(e=>e.stage==='verification'&&e.status==='FAIL'));
 assert.ok(state.history.some(e=>e.stage==='repair'&&e.status==='RECORDED'));
 for(const stage of ['review-spec','review-quality'])assert.ok(state.history.some(e=>e.stage===stage&&e.agent==='other'&&e.model==='model-B'));
 assert.equal(state.coverage.length,2);
 f.ok('switch','fixture','model-C');assert.equal(f.state().status,'PASS');
 const unchanged=f.state().metrics.calls;f.ok('run');assert.equal(f.state().metrics.calls,unchanged);
 fs.appendFileSync(path.join(f.cwd,'product.mjs'),'\n// newer');
 assert.equal(JSON.parse(f.ok('status').stdout).status,'STALE');
 f.ok('run');assert.equal(f.state().status,'PASS');
 fs.appendFileSync(path.join(f.cwd,'tests/acceptance.mjs'),'\n// altered');
 assert.equal(f.run('run').status,1);assert.equal(f.state().status,'BLOCKED');
 assert.ok(before>0);
});
test('missing coverage and dependency cycles block approval',()=>{
 const f=fixture();f.plan();
 const filename=path.join(f.cwd,'harness-spec/traceability.json');
 const trace=JSON.parse(fs.readFileSync(filename));trace.coverage.pop();fs.writeFileSync(filename,JSON.stringify(trace));
 assert.throws(()=>analyze(f.cwd),/mapping/);
 trace.coverage.push({criterion:'AC-02',checks:['sums']});
 trace.tasks[0].dependsOn=['T-02'];fs.writeFileSync(filename,JSON.stringify(trace));
 assert.throws(()=>analyze(f.cwd),/cycle/);
 assert.equal(f.run('approve').status,1);
});
test('no-progress stops before endless repair',()=>{
 const f=fixture('Expense tool [no-progress]');f.plan();f.ok('approve');
 const result=f.run('run');assert.equal(result.status,1);assert.equal(f.state().status,'NO_PROGRESS');
});
test('budget exhaustion can resume after agent/model switch',()=>{
 const f=fixture();f.plan();f.ok('approve');
 const file=path.join(f.cwd,'.harness/config.json');const cfg=JSON.parse(fs.readFileSync(file));cfg.maxAttempts=1;fs.writeFileSync(file,JSON.stringify(cfg));
 assert.equal(f.run('run').status,1);assert.equal(f.state().status,'BUDGET_EXHAUSTED');
 f.ok('switch','other','model-B');f.ok('run');assert.equal(f.state().status,'PASS');
});
test('frozen paths, traversal and duplicate-case proposals are refused before writes',()=>{
 const f=fixture();f.plan();
 assert.throws(()=>applyFiles(f.cwd,'repair',[{path:'tests/acceptance.mjs',content:'weakened'}],['tests/acceptance.mjs']),/Frozen/);
 for(const name of ['../outside','.git/config','.HARNESS/state.json','C:/x','a\\b','con.txt','x./y']){
 assert.throws(()=>applyFiles(f.cwd,'implementation',[{path:name,content:'bad'}],[]));
 }
 assert.throws(()=>applyFiles(f.cwd,'repair',[{path:'new.py',content:'a'},{path:'NEW.py',content:'b'}]),/Duplicate/);
 assert.equal(fs.existsSync(path.join(f.cwd,'new.py')),false);
});
test('pending file transaction is rolled back on recovery',()=>{
 const f=fixture();
 fs.writeFileSync(path.join(f.cwd,'a.txt'),'partial');
 fs.writeFileSync(path.join(f.cwd,'.harness/pending-writes.json'),JSON.stringify([{path:'a.txt',previous:Buffer.from('original').toString('base64'),proposedHash:digest('partial')}]));
 recoverWrites(f.cwd);assert.equal(fs.readFileSync(path.join(f.cwd,'a.txt'),'utf8'),'original');
});
test('active process lock prevents concurrent mutation',()=>{
 const f=fixture();fs.writeFileSync(path.join(f.cwd,'.harness/lock'),String(process.pid));
 assert.equal(f.run('switch','codex').status,1);
 assert.equal(f.run('recover').status,1);
 assert.equal(f.state().agent,'fixture');
});
test('OpenSpec/Spec Kit markdown import carries source content into planning',()=>{
 const f=fixture();const folder=path.join(f.cwd,'incoming');fs.mkdirSync(folder);
 fs.writeFileSync(path.join(folder,'proposal.md'),'# Existing requirement\nRetain compatibility.');
 f.ok('import',folder);
 assert.match(fs.readFileSync(path.join(f.cwd,'harness-spec/imported-spec.md'),'utf8'),/Retain compatibility/);
});
test('accepted change is archived and becomes next change baseline',()=>{
 const f=fixture();f.plan();f.ok('approve');f.ok('run');f.ok('change','Support categories');
 assert.equal(f.state().phase,'discussion');
 assert.match(fs.readFileSync(path.join(f.cwd,'harness-spec/baseline.md'),'utf8'),/AC-01/);
 assert.equal(fs.existsSync(path.join(f.cwd,'.harness/archive',f.state().previous,'state.json')),true);
});
test('test process timeout returns blocked evidence',async()=>{
 const cwd=fs.mkdtempSync(path.join(base,'tests','fixture-'));
 const result=await execute([process.execPath,'-e','setInterval(()=>{},1000)'],150,path.join(cwd,'timeout.log'),cwd);
 assert.equal(result.timedOut,true);
});
test('pause at checkpoint preserves stage and routing can change before resume',()=>{
 const f=fixture();f.ok('pause');f.ok('run');
 assert.equal(f.state().status,'PAUSED');assert.equal(f.state().phase,'discussion');
 f.ok('switch','other','model-B');f.ok('run');assert.equal(f.state().status,'WAITING_INPUT');
 assert.equal(f.state().history.find(e=>e.stage==='discussion'&&e.status==='RUNNING').agent,'other');
});
test('missing executable blocks approval with evidence',()=>{
 const f=fixture();f.plan();
 const file=path.join(f.cwd,'harness-spec/checks.json');const checks=JSON.parse(fs.readFileSync(file));
 checks[0].argv=['nonexistent-harness-test-executable-90210'];fs.writeFileSync(file,JSON.stringify(checks));
 assert.equal(f.run('approve').status,1);assert.equal(f.state().status,'BLOCKED');assert.equal(f.state().phase,'approval');
 assert.match(f.state().checks[0].error,/ENOENT/);
});
test('planning cannot advance using an empty response and stale documents',()=>{
 const f=fixture();f.plan();
 assert.throws(()=>applyFiles(f.cwd,'requirements',[]),/Missing proposed artifact/);
});
test('interrupted change transition restores the accepted revision',()=>{
 const f=fixture();f.plan();f.ok('approve');f.ok('run');f.ok('change','A second request');
 const id=f.state().previous;
 fs.writeFileSync(path.join(f.cwd,'.harness/pending-change.json'),JSON.stringify({id}));
 f.ok('recover');assert.equal(f.state().phase,'complete');
 assert.match(fs.readFileSync(path.join(f.cwd,'harness-spec/requirements.md'),'utf8'),/AC-01/);
});
test('prior review lessons are carried into repairs and later reviewers',()=>{
 const f=fixture('Expense tool [review-reject-once]');f.plan();f.ok('approve');f.ok('run');
 assert.equal(f.state().status,'PASS');
 assert.ok(f.state().history.some(e=>e.stage==='review-spec'&&e.status==='FAIL'));
 const calls=path.join(f.cwd,'.harness/calls');
 const prompts=fs.readdirSync(calls).filter(name=>name.startsWith('repair-')&&name.endsWith('.prompt.txt'));
 assert.ok(prompts.some(name=>fs.readFileSync(path.join(calls,name),'utf8').includes('LESSONS FROM PRIOR REVIEWS')));
});
test('new regression checks reuse the approved command and preserve original tests',()=>{
 const f=fixture('Expense tool [regressions]');f.plan();f.ok('approve');
 const original=fs.readFileSync(path.join(f.cwd,'tests/acceptance.mjs'),'utf8');
 f.ok('run');assert.equal(f.state().status,'PASS');
 assert.equal(f.state().checks.length,2);
 assert.deepEqual(f.state().regressionChecks[0].argv,[process.execPath,'--test','--test-reporter=tap','tests/regression.mjs']);
 assert.equal(fs.readFileSync(path.join(f.cwd,'tests/acceptance.mjs'),'utf8'),original);
 const calls=path.join(f.cwd,'.harness/calls');
 const reviewerPrompt=fs.readdirSync(calls).find(name=>name.startsWith('review-spec-')&&name.endsWith('.prompt.txt'));
 assert.match(fs.readFileSync(path.join(calls,reviewerPrompt),'utf8'),/EFFECTIVE ACCEPTANCE CONTRACT/);
 assert.match(fs.readFileSync(path.join(calls,reviewerPrompt),'utf8'),/regression-1/);
 fs.appendFileSync(path.join(f.cwd,'tests/regression.mjs'),'\n// mutation');
 assert.equal(f.run('recheck').status,1);assert.equal(f.state().status,'BLOCKED');
});
