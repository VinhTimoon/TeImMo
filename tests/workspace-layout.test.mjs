import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
import {invoke} from '../runtime.mjs';
test('stage call directories preserve saved paths and existing flat-layout compatibility',async t=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'teimmo-stage-layout-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const config={agentTimeoutMs:10000,adapters:{fixture:{command:process.execPath,args:['-e',`console.log(JSON.stringify({summary:'fixture',files:[]}))`]}}};
 for(const [stageFolders,id,expected] of [[true,'review-quality-123','.harness/calls/review-quality/'],[false,'repair-456','.harness/calls/'],[true,'unknown-789','.harness/calls/other/']]){
  const call=await invoke(root,{agent:'fixture'},'read-only fixture',{...config,stageFolders},id);
  assert.equal(call.answer,expected+id+'.answer.json');assert.ok(fs.existsSync(path.join(root,call.answer)));assert.ok(fs.existsSync(path.join(root,call.result.log)));
 }
});
