import fs from 'node:fs';
const prompt = fs.readFileSync(process.argv[2], 'utf8');
const stage = prompt.match(/CURRENT STAGE: ([\w-]+)/)[1];
const response = {summary:'Deterministic protocol fixture',questions:[],ready:true,approved:true,findings:[],files:[]};
const add = (path,content) => response.files.push({path,content});
if(stage==='discussion'){
 response.ready=prompt.includes('## User');
 response.questions=response.ready?[]:['Reject negative values?'];
 add('harness-spec/brief.md','A local sum library for personal expense lists with explicit validation.');
}
if(stage==='requirements')add('harness-spec/requirements.md','# Requirements\nAC-01 Sum correctly.\nAC-02 Reject negative inputs with a clear exception.');
if(stage==='design')add('harness-spec/design.md','# Design\nPure ES module total(values), numeric inputs, rejects negatives, zero for empty.');
if(stage==='tasks'){
 add('harness-spec/tasks.md','# Tasks\n- [ ] T-01 Implement total for AC-01.\n- [ ] T-02 Validate inputs for AC-02, depends on T-01.');
 add('tests/acceptance.mjs',"import {test} from 'node:test';import assert from 'node:assert/strict';import {total} from '../product.mjs';test('sum and reject',()=>{assert.equal(total([2,3]),5);assert.throws(()=>total([-1]));});");
 add('harness-spec/checks.json',JSON.stringify([{id:'sums',argv:[process.execPath,'--test','--test-reporter=tap','tests/acceptance.mjs'],files:['tests/acceptance.mjs'],evidence:{format:'node-tap',tests:[{id:'sum-behavior',name:'sum and reject',criteria:['AC-01','AC-02'],cases:['C-01']}]} }]));
}
if(stage==='analysis'){
 add('harness-spec/analysis.md','# Consistency\nAll two criteria map to implementation tasks and executable assertions.');
 add('harness-spec/traceability.json',JSON.stringify({
 criteria:['AC-01','AC-02'],
 tasks:[{id:'T-01',criteria:['AC-01'],dependsOn:[],files:['product.mjs'],checks:['sums']},{id:'T-02',criteria:['AC-02'],dependsOn:['T-01'],files:['product.mjs'],checks:['sums']}],
 coverage:[{criterion:'AC-01',checks:['sums']},{criterion:'AC-02',checks:['sums']}]
 }));
}
if(stage==='implementation')add('product.mjs','export const total = values => 0;');
if(stage==='repair'&&!prompt.includes('[no-progress]'))add('product.mjs',"export function total(values) { if(values.some(value=>value<0)) throw new Error('negative'); return values.reduce((sum,value)=>sum+value,0); }");
if(stage==='repair'&&prompt.includes('[regressions]')){
 add('tests/regression.mjs',"import {test} from 'node:test';import assert from 'node:assert/strict';import {total} from '../product.mjs';test('empty sum',()=>assert.equal(total([]),0));");
 response.regressionTests=[{baseCheck:'sums',file:'tests/regression.mjs',criteria:['AC-01'],evidence:{format:'node-tap',tests:[{id:'empty',name:'empty sum',criteria:['AC-01']}]} }];
}
if(stage==='review-spec'&&prompt.includes('[review-reject-once]')&&!prompt.includes('LESSONS FROM PRIOR REVIEWS')){
 response.approved=false;response.findings=['Preserve the negative-value fix when refining total.'];
}
if(stage==='review-spec'&&prompt.includes('[review-reject-always]')){
 response.approved=false;response.findings=['Repeated fixture rejection with unchanged product.'];
}
if(prompt.includes('[traversal]')&&stage==='implementation')add('../outside.mjs','bad');
console.log(JSON.stringify(response));
