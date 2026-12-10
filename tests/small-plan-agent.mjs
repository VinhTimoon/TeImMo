import fs from 'node:fs';import {domainTemplate} from '../domain.mjs';
const prompt=fs.readFileSync(process.argv[2],'utf8'),stage=prompt.match(/CURRENT STAGE: ([\w-]+)/)[1];
const response={summary:'Bounded expense validation',ready:true,approved:true,questions:[],findings:[],files:[]};
if(stage==='planning'){
 if(prompt.includes('[unknown]')){response.ready=false;response.approved=false;response.questions=['What rounding policy?'];}
 else{
  const d=domainTemplate();d.purpose='Calculate a bounded expense total';d.actors=[{id:'A1',description:'Caller'}];d.scope={in:['Sum values and reject negatives'],out:['Storage and networking']};d.rules=[{id:'R1',statement:'Return a sum or reject negative inputs',source:'Explicit request AC-01 and AC-02',actors:['A1']}];
  d.cases=[{id:'C1',rules:['R1'],kinds:['happy','error','boundary'],given:'Numeric inputs',when:'total is called',then:'Return sum, zero for empty, reject negatives',criteria:['AC-01','AC-02'],checks:['behavior']}];d.dimensions=d.dimensions.map(x=>({...x,status:['happy','error','boundary'].includes(x.id)?'covered':'na',rationale:'Pure local numeric function; no external actors or lifecycle'}));response.domain=d;
  response.files=[{path:'harness-spec/design.md',content:'# Design\nKeep the existing ES module total(values) interface. Reject negatives before summing; no I/O.'},{path:'tests/additional/check.mjs',content:"import {test} from 'node:test';import assert from 'node:assert/strict';import {total} from '../../product.mjs';test('sum and validation',()=>{assert.equal(total([2,3]),5);assert.equal(total([]),0);assert.throws(()=>total([-1]));});"}];
  response.checks=[{id:'behavior',argv:[process.execPath,'--test','--test-reporter=tap','tests/additional/check.mjs'],files:['tests/additional/check.mjs'],evidence:{format:'node-tap',tests:[{id:'sum',name:'sum and validation',criteria:['AC-01','AC-02'],cases:['C1']}]}}];
  if(prompt.includes('[missing-binding]'))response.checks[0].evidence.tests[0].criteria=['AC-01'];
  if(prompt.includes('[drift]'))response.domain.facts=[{id:'F1',statement:'Changed fact',source:'Invented'}];
  if(prompt.includes('[escape]'))response.files.push({path:'product.mjs',content:'malicious edit'});
 }
}
if(['implementation','repair'].includes(stage))response.files=[{path:'product.mjs',content:"export function total(values){if(values.some(x=>x<0))throw new Error('negative');return values.reduce((a,b)=>a+b,0);}"}];
if(stage==='review-quality'&&prompt.includes('[reject]')){response.approved=false;response.findings=['Unresolved real quality defect'];}
console.log(JSON.stringify(response));
