import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {spawnSync} from 'node:child_process';
const cli=path.resolve(import.meta.dirname,'../cli.mjs');
import {domainProposals,domainTemplate} from '../domain.mjs';
test('domain proposal rejects direct file bypass, malformed records and product-stage business edits',()=>{
 const d=domainTemplate();
 for(const stage of ['implementation','repair','review-spec','review-quality'])assert.throws(()=>domainProposals(stage,{files:[],domain:d}),/planning only/);
 assert.throws(()=>domainProposals('discussion',{files:[{path:'harness-spec/domain.json',content:'{}'}]}),/top-level/);
 assert.throws(()=>domainProposals('analysis',{files:[],domain:{version:9}}),/Domain version/);
});
test('opted-in discovery persists an agent-authored domain without letting product stages change it',t=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'teimmo-domain-turn-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));assert.equal(spawnSync('git',['init','-q'],{cwd:root}).status,0);
 const run=(...args)=>spawnSync(process.execPath,[cli,...args],{cwd:root,encoding:'utf8'});
 assert.equal(run('new','Meeting room idea').status,0);assert.equal(run('domain','init').status,0);
 const d=JSON.parse(fs.readFileSync(path.join(root,'harness-spec/domain.json')));d.purpose='Clarify a meeting room booking idea';d.questions=[{id:'Q-01',question:'Who may cancel?',blocking:true,resolution:'',source:''}];
 const response={summary:'Business questions remain',ready:false,questions:['Who may cancel?'],files:[{path:'harness-spec/brief.md',content:'Meeting room idea; ownership unknown.'}],domain:d};
 const adapter=path.join(root,'.harness/agent.mjs');fs.writeFileSync(adapter,'console.log('+JSON.stringify(JSON.stringify(response))+');');
 fs.writeFileSync(path.join(root,'.harness/config.json'),JSON.stringify({maxAttempts:2,agentTimeoutMs:10000,adapters:{fixture:{command:process.execPath,args:[adapter]}},routes:{}}));assert.equal(run('switch','fixture').status,0);
 const result=run('run');assert.equal(result.status,0,result.stderr);assert.equal(JSON.parse(fs.readFileSync(path.join(root,'harness-spec/domain.json'))).purpose,d.purpose);
 const state=JSON.parse(run('status').stdout);assert.equal(state.status,'WAITING_INPUT');assert.equal(state.domainRequired,true);assert.equal(state.phase,'discussion');assert.equal(run('domain','check').status,1);
});
