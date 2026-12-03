import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {spawnSync} from 'node:child_process';import {pathToFileURL} from 'node:url';
import {recoverWrites} from '../artifacts.mjs';
import {recoverReplan} from '../replan.mjs';
const artifacts=pathToFileURL(path.resolve(import.meta.dirname,'../artifacts.mjs')).href;
const replan=pathToFileURL(path.resolve(import.meta.dirname,'../replan.mjs')).href;
function crash(t,boundary){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'teimmo-crash-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 fs.mkdirSync(path.join(root,'.harness'));fs.writeFileSync(path.join(root,'existing.txt'),'original');fs.writeFileSync(path.join(root,'unrelated.txt'),'user work');
 const script=`import fs from 'node:fs';import path from 'node:path';import {applyFiles} from ${JSON.stringify(artifacts)};const root=process.argv[1];const rename=fs.renameSync;let count=0;fs.renameSync=function(a,b,...args){const result=rename.call(this,a,b,...args);if(++count===${boundary})process.kill(process.pid,'SIGKILL');return result;};applyFiles(root,'implementation',[{path:'existing.txt',content:'proposal'},{path:'new.txt',content:'new proposal'}]);`;
 const r=spawnSync(process.execPath,['--input-type=module','-e',script,root],{encoding:'utf8',timeout:10000});assert.notEqual(r.status,0,r.stderr);assert.equal(fs.existsSync(path.join(root,'.harness/pending-writes.json')),true);return root;
}
for(const boundary of [1,2,3])test('actual process kill at write boundary '+boundary+' recovers the original batch',t=>{
 const root=crash(t,boundary);recoverWrites(root);recoverWrites(root);
 assert.equal(fs.readFileSync(path.join(root,'existing.txt'),'utf8'),'original');assert.equal(fs.existsSync(path.join(root,'new.txt')),false);assert.equal(fs.readFileSync(path.join(root,'unrelated.txt'),'utf8'),'user work');
});
test('recovery refuses to overwrite a user edit made after crash before touching other files',t=>{
 const root=crash(t,3);fs.writeFileSync(path.join(root,'existing.txt'),'user edit after crash');
 assert.throws(()=>recoverWrites(root),/Recovery conflict/);
 assert.equal(fs.readFileSync(path.join(root,'existing.txt'),'utf8'),'user edit after crash');assert.equal(fs.readFileSync(path.join(root,'new.txt'),'utf8'),'new proposal');assert.equal(fs.existsSync(path.join(root,'.harness/pending-writes.json')),true);
});
test('recovery refuses to delete a newly edited file after crash',t=>{
 const root=crash(t,3);fs.writeFileSync(path.join(root,'new.txt'),'user revised new file');
 assert.throws(()=>recoverWrites(root),/Recovery conflict/);assert.equal(fs.readFileSync(path.join(root,'new.txt'),'utf8'),'user revised new file');assert.equal(fs.readFileSync(path.join(root,'existing.txt'),'utf8'),'proposal');
});
test('legacy journal without proposed hashes never overwrites unknown user work',t=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'teimmo-legacy-recovery-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 fs.mkdirSync(path.join(root,'.harness'));fs.writeFileSync(path.join(root,'a.txt'),'user work');fs.writeFileSync(path.join(root,'.harness/pending-writes.json'),JSON.stringify([{path:'a.txt',previous:Buffer.from('old').toString('base64')}]));
 assert.throws(()=>recoverWrites(root),/legacy journal/);assert.equal(fs.readFileSync(path.join(root,'a.txt'),'utf8'),'user work');
});
for(const boundary of [1,2,3,4])test('actual process kill during replan boundary '+boundary+' resumes complete transition',t=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'teimmo-replan-kill-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 fs.mkdirSync(path.join(root,'harness-spec'));fs.mkdirSync(path.join(root,'.harness'));fs.mkdirSync(path.join(root,'tests'));fs.writeFileSync(path.join(root,'tests/check.py'),'original test');fs.writeFileSync(path.join(root,'harness-spec/requirements.md'),'approved requirements');
 const state={phase:'verification',status:'BLOCKED',contractHash:'original approval',history:[],regressionChecks:[],regressionSupersessions:[]};fs.writeFileSync(path.join(root,'.harness/state.json'),JSON.stringify(state));
 const script=`import fs from 'node:fs';import {reopenPlan} from ${JSON.stringify(replan)};const root=process.argv[1];const state=JSON.parse(fs.readFileSync(root+'/.harness/state.json'));const rename=fs.renameSync;let count=0;fs.renameSync=function(a,b,...args){const r=rename.call(this,a,b,...args);if(++count===${boundary})process.kill(process.pid,'SIGKILL');return r;};reopenPlan(root,state,[{id:'original',argv:['python','tests/check.py'],files:['tests/check.py']}]);`;
 const r=spawnSync(process.execPath,['--input-type=module','-e',script,root],{timeout:10000});assert.notEqual(r.status,0);assert.equal(recoverReplan(root),true);assert.equal(recoverReplan(root),false);
 const next=JSON.parse(fs.readFileSync(path.join(root,'.harness/state.json')));assert.equal(next.phase,'discussion');assert.equal(next.status,'REOPENED');assert.equal(next.contractHash,null);
 const obligations=JSON.parse(fs.readFileSync(path.join(root,'harness-spec/obligations.json')));assert.equal(obligations.items.length,1);assert.equal(obligations.items[0].status,'active');
 const archiveDir=path.join(root,'.harness/replans'),archives=fs.readdirSync(archiveDir);assert.equal(archives.length,1);const archive=JSON.parse(fs.readFileSync(path.join(archiveDir,archives[0])));assert.equal(archive.state.contractHash,'original approval');assert.equal(archive.tests['tests/check.py'],'original test');assert.equal(fs.readFileSync(path.join(root,'tests/check.py'),'utf8'),'original test');
});
test('actual process kill after approval receipt persists never pretends acceptance and resumes through real checks',t=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'teimmo-approval-kill-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));assert.equal(spawnSync('git',['init','-q'],{cwd:root}).status,0);
 const cli=path.resolve(import.meta.dirname,'../cli.mjs'),adapter=path.resolve(import.meta.dirname,'fixture-agent.mjs');
 const run=(...args)=>spawnSync(process.execPath,[cli,...args],{cwd:root,encoding:'utf8',timeout:30000});
 const ok=(...args)=>{const r=run(...args);assert.equal(r.status,0,r.stderr+r.stdout);return r;};
 ok('new','Approval crash fixture');fs.writeFileSync(path.join(root,'.harness/config.json'),JSON.stringify({maxAttempts:5,agentTimeoutMs:10000,adapters:{fixture:{command:process.execPath,args:[adapter,'{promptFile}']}},routes:{}}));ok('switch','fixture');ok('run');ok('discuss','Reject negative numbers.');
 const target=path.join(root,'.harness/state.json');
 const preload=path.join(root,'.harness/kill-approval.mjs');fs.writeFileSync(preload,`import fs from 'node:fs';const rename=fs.renameSync;fs.renameSync=function(from,to,...args){const r=rename.call(this,from,to,...args);if(fs.realpathSync(to)===fs.realpathSync(${JSON.stringify(target)})){const s=JSON.parse(fs.readFileSync(to));if(s.approvalReceipt&&s.phase==='approval')process.kill(process.pid,'SIGKILL');}return r;};`);
 const killed=spawnSync(process.execPath,['--import',pathToFileURL(preload).href,cli,'approve'],{cwd:root,encoding:'utf8',timeout:15000});assert.notEqual(killed.status,0);
 const interrupted=JSON.parse(fs.readFileSync(target));assert.ok(interrupted.approvalReceipt,killed.stderr);assert.equal(interrupted.phase,'approval');assert.notEqual(interrupted.status,'PASS');assert.ok(fs.existsSync(path.join(root,'.harness/lock')));
 ok('recover');ok('approve');ok('run');const accepted=JSON.parse(ok('status').stdout);assert.equal(accepted.phase,'complete');assert.equal(accepted.status,'PASS');assert.ok(accepted.checks.every(c=>c.code===0&&c.evidence.valid));
});
