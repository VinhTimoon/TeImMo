import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {spawnSync} from 'node:child_process';
import {domainTemplate} from '../domain.mjs';import {smallRequest,smallPlanSchema} from '../small-plan.mjs';
const cli=path.resolve(import.meta.dirname,'../cli.mjs');
function fixture(t,tag=''){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'teimmo-small-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));spawnSync('git',['init','-q'],{cwd:root});
 const run=(...args)=>spawnSync(process.execPath,[cli,...args],{cwd:root,encoding:'utf8',timeout:30000});const ok=(...args)=>{const r=run(...args);assert.equal(r.status,0,r.stderr+'\n'+r.stdout);return r;};
 ok('new','Existing change');fs.writeFileSync(path.join(root,'product.mjs'),'export const total=values=>0;');
 const request={request:'AC-01 Sum numeric values and return zero for empty. AC-02 Reject negatives. '+tag,files:['product.mjs']};fs.writeFileSync(path.join(root,'.harness/request.json'),JSON.stringify(request));
 const cfg=JSON.parse(fs.readFileSync(path.join(root,'.harness/config.json')));cfg.adapters={fixture:{command:process.execPath,args:[path.join(import.meta.dirname,'small-plan-agent.mjs'),'{promptFile}']}};cfg.agentTimeoutMs=10000;fs.writeFileSync(path.join(root,'.harness/config.json'),JSON.stringify(cfg));ok('switch','fixture');
 return {root,run,ok,request,state:()=>JSON.parse(fs.readFileSync(path.join(root,'.harness/state.json')))};
}
test('small planning reaches explicit approval in one call, freezes tests, executes both reviews and reuses only matching integration evidence',t=>{
 const f=fixture(t),configFile=path.join(f.root,'.harness/config.json'),config=JSON.parse(fs.readFileSync(configFile));config.executionMode='change';fs.writeFileSync(configFile,JSON.stringify(config));
 f.ok('plan-small','.harness/request.json');f.ok('run');let s=f.state();assert.equal(s.phase,'approval');assert.equal(s.metrics.calls,1);assert.equal(fs.readFileSync(path.join(f.root,'product.mjs'),'utf8'),'export const total=values=>0;');assert.equal(s.approvalReceipt,undefined);
 const testfile=path.join(f.root,'tests/additional/check.mjs'),frozen=fs.readFileSync(testfile,'utf8');f.ok('approve');f.ok('run');s=f.state();assert.equal(s.status,'PASS');assert.equal(s.metrics.calls,4);assert.equal(fs.readFileSync(testfile,'utf8'),frozen);
 for(const stage of ['review-spec','review-quality'])assert.equal(s.history.filter(e=>e.stage===stage&&e.status==='RUNNING').length,1);
 assert.ok(s.history.some(e=>e.status==='REVIEWS_REUSED'));assert.equal(s.history.filter(e=>e.stage==='verification'&&e.status==='PASS').length,2);
 assert.notEqual(f.run('plan-small','.harness/request.json').status,0);
});
test('small planner stops on consequential questions without writing artifacts or auto-approving',t=>{
 const f=fixture(t,'[unknown]');f.ok('plan-small','.harness/request.json');f.ok('run');assert.equal(f.state().status,'WAITING_INPUT');assert.equal(f.state().metrics.calls,1);assert.equal(fs.existsSync(path.join(f.root,'harness-spec/requirements.md')),false);assert.notEqual(f.run('approve').status,0);f.ok('replan');assert.equal(f.state().smallPlan,undefined);
});
test('small planning preserves original criteria bindings and cannot write products or silently rewrite existing facts',t=>{
 for(const tag of ['[missing-binding]','[escape]','[drift]']){
  const f=fixture(t,tag);
  if(tag==='[drift]'){const d=domainTemplate();d.facts=[{id:'F1',statement:'Original fact',source:'Requester'}];fs.writeFileSync(path.join(f.root,'harness-spec/domain.json'),JSON.stringify(d));}
  f.ok('plan-small','.harness/request.json');assert.notEqual(f.run('run').status,0);assert.notEqual(f.state().phase,'approval');assert.equal(fs.readFileSync(path.join(f.root,'product.mjs'),'utf8'),'export const total=values=>0;');
 }
});
test('small planning refuses ambiguous, unbounded, nonexistent and unresolved requests before invoking a model',t=>{
 const f=fixture(t);for(const value of [{request:'Fix it',files:['product.mjs']},{request:'AC-01 Something',files:['missing.mjs']},{request:'AC-01 Something',files:['../outside.mjs']},{request:'AC-01 Something',files:['harness-spec/domain.json']}])assert.throws(()=>smallRequest(f.root,value));
 const d=domainTemplate();d.questions=[{id:'Q1',question:'Policy?',blocking:true,resolution:'',source:''}];fs.writeFileSync(path.join(f.root,'harness-spec/domain.json'),JSON.stringify(d));assert.throws(()=>smallRequest(f.root,f.request),/Resolve blocking/);assert.equal(f.state().metrics.calls,0);
});
test('planning output schema structurally requires term and meaning strings instead of accepting vocabulary aliases',()=>{
 const domain=smallPlanSchema.properties.domain.anyOf[0],terms=domain.properties.terms.items;
 assert.deepEqual(terms.required,['term','meaning']);assert.equal(terms.properties.term.type,'string');assert.equal(terms.properties.meaning.type,'string');assert.equal(terms.additionalProperties,false);
 function strict(s){if(s.type==='object'){assert.deepEqual(s.required,Object.keys(s.properties));assert.equal(s.additionalProperties,false);Object.values(s.properties).forEach(strict);}if(s.items)strict(s.items);if(s.anyOf)s.anyOf.forEach(strict);}strict(smallPlanSchema);
});
test('frozen small-plan tests and review rejection remain acceptance blockers',t=>{
 const f=fixture(t,'[reject]');f.ok('plan-small','.harness/request.json');f.ok('run');f.ok('approve');assert.notEqual(f.run('run').status,0);assert.notEqual(f.state().status,'PASS');
 const file=path.join(f.root,'tests/additional/check.mjs');fs.appendFileSync(file,'\n// altered');assert.notEqual(f.run('run').status,0);assert.match(f.state().history.at(-1).detail,/Approved specification or tests changed/);
});
test('integration reruns both reviews when the environment changes after the first quality review',t=>{
 const f=fixture(t),adapter=path.join(f.root,'.harness/adapter.mjs');
 let source=fs.readFileSync(path.join(import.meta.dirname,'small-plan-agent.mjs'),'utf8');source=source.replace("import {domainTemplate} from '../domain.mjs';","import {domainTemplate} from "+JSON.stringify(new URL('../domain.mjs',import.meta.url).href)+';');
 source=source.replace('console.log(JSON.stringify(response));',`if(stage==='review-quality'&&!fs.existsSync('.harness/env-change')){fs.writeFileSync('.harness/env-change','yes');fs.writeFileSync('.harness/environment.txt','new environment');}console.log(JSON.stringify(response));`);
 fs.writeFileSync(adapter,source);fs.writeFileSync(path.join(f.root,'.harness/environment.txt'),'initial environment');
 const configFile=path.join(f.root,'.harness/config.json'),cfg=JSON.parse(fs.readFileSync(configFile));cfg.adapters.fixture.args=[adapter,'{promptFile}'];cfg.evidenceInputs=['.harness/environment.txt'];fs.writeFileSync(configFile,JSON.stringify(cfg));
 f.ok('plan-small','.harness/request.json');f.ok('run');f.ok('approve');f.ok('run');const s=f.state();assert.equal(s.status,'PASS');assert.equal(s.metrics.calls,6);assert.equal(s.history.filter(e=>e.stage==='review-quality'&&e.status==='RUNNING').length,2);assert.equal(s.history.some(e=>e.status==='REVIEWS_REUSED'),false);
});
