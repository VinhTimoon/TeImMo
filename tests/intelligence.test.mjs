import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {domainTemplate,domainDelta,assertDomainContinuity} from '../domain.mjs';
import {workflowProfile,repairRoute,recordProgress,captureEpisode,readLearning,addFeedback,relevantLessons,evaluationCandidates} from '../intelligence.mjs';
import {buildContext,searchSources} from '../context.mjs';

const cli=path.resolve(import.meta.dirname,'../cli.mjs');
function fixture(t){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'teimmo-intelligence-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 assert.equal(spawnSync('git',['init','-q'],{cwd:root}).status,0);
 const put=(name,value)=>{const target=path.join(root,name);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,typeof value==='string'?value:JSON.stringify(value));};
 const run=(...args)=>spawnSync(process.execPath,[cli,...args],{cwd:root,encoding:'utf8',timeout:30000});
 const ok=(...args)=>{const r=run(...args);assert.equal(r.status,0,r.stderr+'\n'+r.stdout);return r;};
 return {root,put,run,ok,read:name=>JSON.parse(fs.readFileSync(path.join(root,name)))};
}
function business(){const d=domainTemplate();d.purpose='Reserve rooms';d.facts=[{id:'F-02',statement:'Two rooms are available',source:'User answer 1'}];d.actors=[{id:'A1',description:'Member'}];d.rules=[{id:'R1',statement:'Only the owner may cancel',source:'User answer 2',actors:['A1']}];d.decisions=[{id:'D1',statement:'Use UTC',source:'User answer 3',status:'confirmed'}];return d;}
const failed=id=>({id:'behavior',code:1,evidence:{valid:false,gaps:[],tests:[{id,status:'failed'}]}});

test('business continuity catches reused fact IDs, deletions and weakened confirmed policy',()=>{
 const d=business();
 for(const mutate of [x=>x.facts[0].statement='Booking uses chat',x=>x.facts=[],x=>x.decisions[0].status='proposed',x=>x.rules[0].statement='Anyone may cancel',x=>x.facts[0].source='Fabricated replacement']){
  const next=structuredClone(d);mutate(next);assert.ok(domainDelta(d,next).length);assert.throws(()=>assertDomainContinuity(d,next),/Business continuity blocked/);
 }
 const next=structuredClone(d);next.facts.push({id:'F-03',statement:'API only',source:'User answer 4'});next.dimensions[0].status='covered';
 assert.deepEqual(domainDelta(d,next),[]);assert.doesNotThrow(()=>assertDomainContinuity(d,next));
});
test('case bindings can be refined without silently changing accepted outcomes or dropping rules',()=>{
 const d=business();d.cases=[{id:'C1',rules:['R1'],kinds:['happy'],given:'An owner',when:'Cancel',then:'Reservation is canceled',criteria:[],checks:[]}];
 const next=structuredClone(d);next.cases[0].criteria=['AC-01'];next.cases[0].checks=['cancel'];next.cases[0].kinds.push('permission');assert.deepEqual(domainDelta(d,next),[]);
 next.cases[0].then='Any caller cancels';assert.throws(()=>assertDomainContinuity(d,next),/C1.then/);
});
test('continuity prevents downgrading unanswered blocking questions and broadening rule actors',()=>{
 const d=business();d.questions=[{id:'Q1',question:'Who can cancel?',blocking:true,resolution:'',source:''}];d.actors.push({id:'A2',description:'Other member'});
 const next=structuredClone(d);next.questions[0].blocking=false;assert.throws(()=>assertDomainContinuity(d,next),/Q1.blocking/);
 next.questions[0].blocking=true;next.rules[0].actors.push('A2');assert.throws(()=>assertDomainContinuity(d,next),/R1.actors/);
});
test('domain save rejects drift atomically and explicit reconcile records exact impact hashes',t=>{
 const f=fixture(t);f.ok('new','Room booking');f.ok('domain','init');f.put('.harness/candidate.json',business());f.ok('domain','save','.harness/candidate.json');
 const next=business();next.facts[0].statement='Three rooms are available';f.put('.harness/candidate.json',next);
 assert.notEqual(f.run('domain','save','.harness/candidate.json').status,0);assert.equal(f.read('harness-spec/domain.json').facts[0].statement,'Two rooms are available');
 assert.equal(JSON.parse(f.ok('domain','diff','.harness/candidate.json').stdout)[0].id,'F-02.statement');
 assert.notEqual(f.run('domain','reconcile','.harness/candidate.json').status,0);
 f.ok('domain','reconcile','.harness/candidate.json','User explicitly added the third room');assert.equal(f.read('harness-spec/domain.json').facts[0].statement,next.facts[0].statement);
 const receipt=f.read('.harness/domain-reconciliations/'+fs.readdirSync(path.join(f.root,'.harness/domain-reconciliations'))[0]);assert.notEqual(receipt.beforeHash,receipt.afterHash);assert.equal(receipt.identityVerified,false);assert.equal(receipt.changes[0].id,'F-02.statement');
});
test('model-authored drift stops once before applying accompanying artifacts',t=>{
 const f=fixture(t);f.ok('new','Room booking');f.ok('domain','init');f.put('.harness/candidate.json',business());f.ok('domain','save','.harness/candidate.json');
 const d=business();d.facts[0].statement='A different meaning';
 f.put('.harness/agent.mjs','console.log('+JSON.stringify(JSON.stringify({summary:'Drift',files:[{path:'harness-spec/brief.md',content:'Should not be applied'}],domain:d,questions:[],ready:true}))+');');
 f.put('.harness/config.json',{maxAttempts:3,agentTimeoutMs:10000,adapters:{fixture:{command:process.execPath,args:[path.join(f.root,'.harness/agent.mjs')]}},routes:{}});f.ok('switch','fixture');
 const r=f.run('run');assert.notEqual(r.status,0);assert.match(r.stderr,/Business continuity blocked/);assert.equal(f.read('.harness/state.json').metrics.calls,1);assert.equal(fs.existsSync(path.join(f.root,'harness-spec/brief.md')),false);
});
test('failure signatures detect code churn and oscillation while new failures and tasks reset stalls',()=>{
 const s={};recordProgress(s,{checks:[failed('permission')],sourceHash:'a'});recordProgress(s,{checks:[failed('permission')],sourceHash:'b'});assert.equal(s.noProgress,1);
 recordProgress(s,{checks:[failed('permission')],sourceHash:'c'});assert.equal(s.noProgress,2);assert.match(s.repairProgress.recommendation,/new causal hypothesis/);
 recordProgress(s,{checks:[failed('persistence')],sourceHash:'d'});assert.equal(s.noProgress,0);
 recordProgress(s,{checks:[failed('permission')],sourceHash:'e'});assert.equal(s.noProgress,1);
 recordProgress(s,{taskId:'T-02',checks:[failed('permission')]});assert.equal(s.noProgress,0);
});
test('risk profiles escalate persistence and permission work without removing reviews for quick tasks',()=>{
 const plan={trace:{tasks:[{files:['total.mjs']}],criteria:['AC-01']}};
 assert.equal(workflowProfile({profile:'auto'},null,plan).effective,'quick');assert.equal(workflowProfile({},null,plan).effective,'standard');
 assert.match(workflowProfile({profile:'quick'},null,plan).instruction,/both reviews/);
 const d=business();d.cases=[{kinds:['permission','data']}];assert.equal(workflowProfile({profile:'quick'},d,plan).effective,'deep');
 assert.throws(()=>workflowProfile({profile:'fast'}),/Unknown workflow profile/);
 const fallback={agent:'fixture',model:'small'};assert.deepEqual(repairRoute({}, {repairProgress:{stalls:2}},fallback),fallback);
 assert.deepEqual(repairRoute({repairEscalation:[{afterStalls:1,agent:'reviewed-route',model:'explicit-model'}]},{repairProgress:{stalls:1}},fallback),{agent:'reviewed-route',model:'explicit-model'});
});
test('an explicitly configured repair route is used after a behavioral stall without resetting the bounded task',t=>{
 const f=fixture(t);f.ok('new','Escalation workload');
 const adapterSource=fs.readFileSync(path.join(import.meta.dirname,'fixture-agent.mjs'),'utf8');
 f.put('.harness/first.mjs',adapterSource.replace('console.log(JSON.stringify(response));',`if(stage==='repair')response.files=[{path:'product.mjs',content:'export const total=values=>0; // attempt '+Date.now()}];console.log(JSON.stringify(response));`));
 f.put('.harness/second.mjs',adapterSource);
 const adapter=file=>({command:process.execPath,args:[path.join(f.root,'.harness',file),'{promptFile}']});
 f.put('.harness/config.json',{maxAttempts:8,agentTimeoutMs:10000,adapters:{fixture:adapter('first.mjs'),expert:adapter('second.mjs')},routes:{},repairEscalation:[{afterStalls:1,agent:'expert',model:'explicit-model'}]});
 f.ok('switch','fixture');f.ok('run');f.ok('discuss','Reject negative values');f.ok('approve');f.ok('run');
 const s=f.read('.harness/state.json');assert.equal(s.status,'PASS');const repairs=s.history.filter(e=>e.stage==='repair'&&e.status==='RUNNING');assert.deepEqual(repairs.map(e=>e.agent),['fixture','expert']);assert.equal(repairs[1].model,'explicit-model');
});
test('context follows relative imports before unrelated alphabetical files under a tight budget',t=>{
 const f=fixture(t);f.put('src/main.mjs',"import {guard} from '../z/guard.mjs'; export const run=guard;");f.put('z/guard.mjs','export const guard=value=>value.owner===value.caller;');f.put('aaa-unrelated.txt','noise'.repeat(5000));
 f.put('unrelated/AGENTS.md','Unrelated instructions');f.put('src/AGENTS.md','Instructions for this module');
 const c=buildContext(f.root,{focus:['src/main.mjs'],budget:1200,chunk:150,focusChunk:250});
 assert.equal(c.manifest.entries.find(x=>x.path==='z/guard.mjs').selection,'static-dependency');assert.match(c.text,/value.owner===value.caller/);
 assert.equal(c.manifest.entries.find(x=>x.path==='unrelated/AGENTS.md').reason,'instructions-outside-focused-scope');assert.match(c.text,/Instructions for this module/);
});
test('bounded search and context excerpts retrieve late failure symbols with real source ranges',t=>{
 const f=fixture(t);f.put('large.mjs','// padding\n'.repeat(3000)+'export function recoverLease(){return "permission boundary";}\n');
 for(const name of ['.env','.npmrc','.netrc','.aws/credentials','.ssh/config','id_rsa'])f.put(name,'recoverLease=private');
 const result=searchSources(f.root,'recoverLease');assert.equal(result.matches[0].path,'large.mjs');assert.ok(result.matches[0].startLine>2000);assert.match(result.matches[0].content,/recoverLease/);
 assert.equal(result.matches.length,1);
 const c=buildContext(f.root,{focus:['large.mjs'],query:'recoverLease',budget:1200,focusChunk:500});assert.match(c.text,/recoverLease/);assert.equal(c.manifest.entries[0].status,'partial');assert.ok(c.manifest.entries[0].startLine>2000);
});
test('curated feedback remains local, scoped and proposed when exported to evaluation candidates',t=>{
 const f=fixture(t),s={metrics:{calls:3},taskRuns:[{id:'T1',status:'running',files:['src/api.mjs']}]};
 captureEpisode(f.root,s,{at:'2026-12-10T00:00:00Z',stage:'repair',status:'NO_PROGRESS',detail:'Repeated failure',agent:'fixture'});
 const id=readLearning(f.root).episodes[0].id;assert.deepEqual(relevantLessons(f.root,{stage:'repair'}),[]);
 addFeedback(f.root,id,'Reproduce owner cancellation before changing storage');assert.equal(relevantLessons(f.root,{stage:'repair'}).length,1);assert.equal(relevantLessons(f.root,{stage:'design',files:['other.mjs']}).length,0);
 const e=evaluationCandidates(f.root);assert.equal(e.status,'proposed-not-validated');assert.equal(e.cases[0].expectations.length,1);
 assert.throws(()=>addFeedback(f.root,'missing','note'),/Unknown feedback episode/);
});
test('CLI stops code-changing but behaviorally identical repair loops and keeps curated feedback inspectable',t=>{
 const f=fixture(t);f.ok('new','Churning repair');
 const adapterSource=fs.readFileSync(path.join(import.meta.dirname,'fixture-agent.mjs'),'utf8');
 f.put('.harness/agent.mjs',adapterSource.replace('console.log(JSON.stringify(response));',`if(stage==='repair'){response.files=[{path:'product.mjs',content:'export const total=values=>0; // '+Date.now()}];}console.log(JSON.stringify(response));`));
 f.put('.harness/config.json',{maxAttempts:8,agentTimeoutMs:10000,adapters:{fixture:{command:process.execPath,args:[path.join(f.root,'.harness/agent.mjs'),'{promptFile}']}},routes:{},executionMode:'tasks',profile:'quick'});
 f.ok('switch','fixture');f.ok('run');f.ok('discuss','Reject negative values');f.ok('approve');
 assert.notEqual(f.run('run').status,0);const state=f.read('.harness/state.json');assert.equal(state.status,'NO_PROGRESS');assert.equal(state.history.filter(e=>e.stage==='repair'&&e.status==='RUNNING').length,2);
 const episodes=JSON.parse(f.ok('feedback').stdout).episodes;const id=episodes.at(-1).id;f.ok('feedback','add',id,'Investigate the sum implementation');const candidates=JSON.parse(f.ok('feedback','export').stdout);assert.equal(candidates.cases.length,1);
 f.ok('switch','fixture');assert.equal(f.read('.harness/state.json').repairProgress,undefined);
});
