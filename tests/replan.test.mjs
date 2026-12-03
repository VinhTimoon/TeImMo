import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {reopenPlan,recoverReplan,planReviewContext} from '../replan.mjs';
import {inheritedChecks,retireObligation} from '../obligations.mjs';
function fixture(t){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'teimmo-replan-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 fs.mkdirSync(path.join(root,'harness-spec'));fs.mkdirSync(path.join(root,'tests'));
 fs.writeFileSync(path.join(root,'harness-spec/requirements.md'),'Original contract');fs.writeFileSync(path.join(root,'tests/check.mjs'),'Original assertion');
 const checks=[{id:'original',argv:['node','tests/check.mjs'],files:['tests/check.mjs']},{id:'regression-7',argv:['node','tests/check.mjs','regression'],files:['tests/check.mjs']}];
 const state={phase:'verification',status:'BLOCKED',contractHash:'frozen',history:[],regressionChecks:[checks[1]],regressionHash:'frozen',regressionSupersessions:[],taskRuns:[{id:'T-01',status:'accepted'}]};
 return {root,checks,state};
}
test('blocked replan archives prior evidence and preserves original and regression obligations',t=>{
 const f=fixture(t),next=reopenPlan(f.root,f.state,f.checks);
 assert.equal(next.phase,'discussion');assert.equal(next.status,'REOPENED');assert.deepEqual(next.regressionChecks,[]);
 const entries=inheritedChecks(f.root);assert.equal(entries.length,2);
 assert.equal(fs.readFileSync(path.join(f.root,'tests/check.mjs'),'utf8'),'Original assertion');
 const dir=path.join(f.root,'.harness/replans'),archive=JSON.parse(fs.readFileSync(path.join(dir,fs.readdirSync(dir)[0])));
 assert.equal(archive.state.status,'BLOCKED');assert.equal(archive.documents['requirements.md'],'Original contract');
 assert.equal(archive.tests['tests/check.mjs'],'Original assertion');
 retireObligation(f.root,entries.find(x=>x.argv.includes('regression')).id,'Invalid platform assumption; replace with tested Windows identity guards');
 assert.equal(inheritedChecks(f.root).length,1);assert.equal(inheritedChecks(f.root)[0].argv.length,2);
});
test('replan resumes after state replacement fails without duplicating obligations',t=>{
 const f=fixture(t),rename=fs.renameSync;
 fs.renameSync=function(from,to,...args){if(to===path.join(f.root,'.harness/state.json'))throw Object.assign(new Error('simulated interrupted write'),{code:'EIO'});return rename.call(this,from,to,...args);};
 try{assert.throws(()=>reopenPlan(f.root,f.state,f.checks),/simulated/);}finally{fs.renameSync=rename;}
 assert.equal(recoverReplan(f.root),true);assert.equal(recoverReplan(f.root),false);
 assert.equal(inheritedChecks(f.root).length,2);assert.equal(JSON.parse(fs.readFileSync(path.join(f.root,'.harness/state.json'))).status,'REOPENED');
});

test('review context scopes lessons to the current plan while retaining supersession rationale',t=>{
 const f=fixture(t);f.state.history.push({stage:'review-quality',status:'FAIL',detail:'obsolete policy'});
 f.state.regressionSupersessions=[{from:'regression-7',to:'replacement',reason:'Old assertion did not exercise the current reader'}];
 const next=reopenPlan(f.root,f.state,f.checks);
 next.history.push({stage:'review-quality',status:'FAIL',detail:'current defect'});
 const context=planReviewContext(f.root,next);
 assert.deepEqual(context.lessons.map(x=>x.detail),['current defect']);
 assert.equal(context.superseded[0].original.id,'regression-7');assert.match(context.superseded[0].reason,/Old assertion/);
});
