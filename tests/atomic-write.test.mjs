import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {write} from '../artifacts.mjs';

test('atomic state replacement survives a transient Windows reader lock',t=>{
 if(process.platform!=='win32'){t.skip('Windows rename semantics');return;}
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'teimmo-atomic-'));
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const target=path.join(dir,'state.json');fs.writeFileSync(target,'old');
 const original=fs.renameSync;let attempts=0;
 fs.renameSync=function(from,to){
  if(to===target&&attempts++===0){const error=new Error('temporarily in use');error.code='EPERM';throw error;}
  return original.call(this,from,to);
 };
 try{write(target,'new');}finally{fs.renameSync=original;}
 assert.equal(fs.readFileSync(target,'utf8'),'new');assert.equal(attempts,2);
 assert.deepEqual(fs.readdirSync(dir),['state.json']);
});
