import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fixture} from './dashboard-fixture.mjs';
import {buildStatus} from '../dashboard-state.mjs';

test('dashboard displays a real CLI replan checkpoint with null taskRuns',t=>{
 const f=fixture(t);f.state.phase='discussion';f.state.status='NEW';f.save();
 const result=spawnSync(process.execPath,[path.resolve(import.meta.dirname,'../cli.mjs'),'replan'],{cwd:f.root,encoding:'utf8',timeout:10000});
 assert.equal(result.status,0,result.stderr);
 assert.equal(JSON.parse(fs.readFileSync(path.join(f.root,'.harness/state.json'))).taskRuns,null);
 const view=buildStatus(f.root);assert.equal(view.phase,'discussion');assert.equal(view.status,'REOPENED');assert.deepEqual(view.tasks,[]);
});

test('dashboard rejects a symlinked persisted-state directory',t=>{
 const f=fixture(t);const original=path.join(f.root,'.harness'),moved=path.join(f.root,'stored-run');
 fs.renameSync(original,moved);fs.symlinkSync(moved,original,'junction');
 assert.throws(()=>buildStatus(f.root),/Symlink|ordinary directory/);
});

test('dashboard rejects a parent directory replacement during identity acquisition',t=>{
 const f=fixture(t),harness=path.join(f.root,'.harness'),alternate=path.join(f.root,'alternate');
 fs.mkdirSync(alternate);
 const original=fs.lstatSync;let checks=0;
 fs.lstatSync=function(file,...args){
  if(file===harness && ++checks===2)return original.call(this,alternate,...args);
  return original.call(this,file,...args);
 };
 try{assert.throws(()=>buildStatus(f.root),/changed while being acquired/);assert.ok(checks>=2);}finally{fs.lstatSync=original;}
});

test('descriptor replacement is rejected before reading bytes from a different file',t=>{
 const f=fixture(t),other=path.join(f.root,'other.json');fs.writeFileSync(other,'{"private":"test-only"}');
 const originalOpen=fs.openSync,originalRead=fs.readSync;let substituted,bytesRead=false;
 fs.openSync=function(file,...args){if(file===path.join(f.root,'.harness/state.json')){substituted=originalOpen.call(this,other,...args);return substituted;}return originalOpen.call(this,file,...args);};
 fs.readSync=function(fd,...args){if(fd===substituted)bytesRead=true;return originalRead.call(this,fd,...args);};
 try{assert.throws(()=>buildStatus(f.root),/changed before reading/);assert.equal(bytesRead,false);}finally{fs.openSync=originalOpen;fs.readSync=originalRead;}
});

test('Windows junction swap during open cannot supply external state bytes',t=>{
 if(process.platform!=='win32')return t.skip('Windows junction behavior');
 const f=fixture(t),harness=path.join(f.root,'.harness'),saved=path.join(f.root,'saved-run'),external=path.join(f.root,'external-run');
 fs.mkdirSync(external);fs.copyFileSync(path.join(harness,'state.json'),path.join(external,'state.json'));
 const originalOpen=fs.openSync,originalRead=fs.readSync;let openedThroughJunction=false,externalDescriptor,bytesRead=false;
 fs.openSync=function(file,...args){
  if(file!==path.join(harness,'state.json'))return originalOpen.call(this,file,...args);
  fs.renameSync(harness,saved);
  try{
   fs.symlinkSync(external,harness,'junction');
   externalDescriptor=originalOpen.call(this,file,...args);
   openedThroughJunction=true;
   return externalDescriptor;
  }finally{
   fs.rmdirSync(harness);
   fs.renameSync(saved,harness);
  }
 };
 fs.readSync=function(fd,...args){if(fd===externalDescriptor)bytesRead=true;return originalRead.call(this,fd,...args);};
 try{assert.throws(()=>buildStatus(f.root),/changed before reading|ordinary file/);assert.equal(openedThroughJunction,true);assert.equal(bytesRead,false);}finally{fs.openSync=originalOpen;fs.readSync=originalRead;}
});

test('active dashboard remains readable as harness adds ordinary call logs',t=>{
 const f=fixture(t);f.state.phase='implementation';f.state.status='RUNNING';f.save();
 const original=fs.openSync;let added=false;
 fs.openSync=function(file,...args){
  if(!added&&file===path.join(f.root,'.harness/state.json')){
    added=true;fs.writeFileSync(path.join(f.root,'.harness','new-call.log'),'progress');
  }
  return original.call(this,file,...args);
 };
 try{assert.equal(buildStatus(f.root).status,'RUNNING');assert.equal(added,true);}finally{fs.openSync=original;}
});
