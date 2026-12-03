import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {prepareWorkspace,collectWorkspace} from '../native-workspace.mjs';
import {invoke} from '../runtime.mjs';
const base=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
function fixture(){
 const root=fs.mkdtempSync(path.join(base,'tests/fixture-native-'));
 spawnSync('git',['init','-q'],{cwd:root});
 for(const [name,text] of Object.entries({'app.mjs':'export const value=1;','tests/check.mjs':'frozen test','harness-spec/brief.md':'approved brief','.gitignore':'.harness/\n.env\nignored/\n'})){
  fs.mkdirSync(path.dirname(path.join(root,name)),{recursive:true});fs.writeFileSync(path.join(root,name),text);
 }
 fs.writeFileSync(path.join(root,'.env'),'SECRET=not-copied');
 fs.writeFileSync(path.join(root,'certificate.PFX'),'PRIVATE-KEY');
 const ws=prepareWorkspace(root,path.join(root,'.harness/native/test/workspace'),['tests/check.mjs']);
 return {root,ws,write:(name,text)=>{const f=path.join(ws.directory,name);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,text);},collect:()=>collectWorkspace(ws,{allowed:['app.mjs','new.mjs'],frozen:['tests/check.mjs']})};
}
test('native snapshot is independent, omits secrets and collects actual changes',()=>{
 const f=fixture();assert.equal(fs.existsSync(path.join(f.ws.directory,'.env')),false);
 assert.equal(fs.existsSync(path.join(f.ws.directory,'certificate.PFX')),false);
 f.write('app.mjs','export const value=2;');f.write('new.mjs','export const next=3;');
 assert.deepEqual(f.collect().map(x=>x.path),['app.mjs','new.mjs']);
 assert.equal(fs.readFileSync(path.join(f.root,'app.mjs'),'utf8'),'export const value=1;');
});
test('native frozen tests and specs reject the complete patch',()=>{
 for(const name of ['tests/check.mjs','harness-spec/brief.md']){const f=fixture();f.write('app.mjs','okay');f.write(name,'weakened');assert.throws(f.collect,/Frozen acceptance contract/);}
});
test('native unexpected files, deletions, ignore manipulation and binary outputs fail closed',()=>{
 let f=fixture();f.write('unexpected.mjs','bad');assert.throws(f.collect,/outside approved/);
 f=fixture();fs.unlinkSync(path.join(f.ws.directory,'tests/check.mjs'));assert.throws(f.collect,/deletions/);
 f=fixture();f.write('.gitignore','*');f.write('app.mjs','new');assert.throws(f.collect,/outside approved/);
 f=fixture();f.write('app.mjs',Buffer.from([0,1,2]));assert.throws(f.collect,/must be text/);
});
test('native ignored generated outputs are discarded; allowed ignored outputs are collected',()=>{
 const f=fixture();f.write('ignored/output.txt','temporary');assert.deepEqual(f.collect(),[]);
 f.write('ignored/product.mjs','export const result=1;');
 assert.deepEqual(collectWorkspace(f.ws,{allowed:['ignored/product.mjs']}).map(x=>x.path),['ignored/product.mjs']);
});

test('explicit provider blocked response halts instead of recording implementation',async()=>{
 const f=fixture();
 const cfg={agentTimeoutMs:10000,adapters:{probe:{command:process.execPath,args:['-e',`console.log(JSON.stringify({summary:'Cannot execute',files:[],blocked:{category:'environment',reason:'test sandbox unavailable'}}))`]}}};
 await assert.rejects(invoke(f.root,{agent:'probe'},'fixture protocol',cfg,'blocked-probe'),/Agent reported blocked execution/);
 assert.equal(fs.readFileSync(path.join(f.root,'app.mjs'),'utf8'),'export const value=1;');
});
