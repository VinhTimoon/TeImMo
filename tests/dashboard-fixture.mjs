import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {spawnSync} from 'node:child_process';
import {snapshot} from '../artifacts.mjs';
import {environmentFingerprint} from '../evidence.mjs';
export function fixture(t){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'teimmo-dashboard-'));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));spawnSync('git',['init','-q'],{cwd:root});
 fs.mkdirSync(path.join(root,'.harness'));fs.writeFileSync(path.join(root,'.gitignore'),'.harness/\n');fs.writeFileSync(path.join(root,'product.mjs'),'export const n=1;');
 const config={routes:{repair:{agent:'codex',model:'replacement-model'}},adapters:{secret:'PRIVATE-ADAPTER'}};
 const state={title:'Real harness project',phase:'complete',status:'PASS',agent:'codex',model:'model-one',evidenceVersion:1,sourceHash:snapshot(root),environmentHash:environmentFingerprint(root,config),metrics:{calls:8,agentMs:1500},taskRuns:[{id:'T-01',status:'accepted',criteria:['AC-01'],files:['PRIVATE-FILE']},{id:'T-02',status:'pending',criteria:['AC-02']}],coverage:[{criterion:'AC-01',tasks:['T-01'],checks:['view']}],checks:[{id:'view',code:0,log:'PRIVATE-LOG',stdout:'PRIVATE-STDOUT',evidence:{valid:true,tests:[{id:'case',name:'actual behavior',status:'passed'}]}}],history:[{at:'2026-12-03',stage:'verification',status:'PASS',agent:'codex',model:'model-one',detail:'PRIVATE-DETAIL'}],privateValue:'PRIVATE-STATE'};
 const save=()=>{fs.writeFileSync(path.join(root,'.harness/state.json'),JSON.stringify(state));fs.writeFileSync(path.join(root,'.harness/config.json'),JSON.stringify(config));};save();
 return {root,state,config,save};
}
