import fs from 'node:fs';
import path from 'node:path';
import {assert,readJson} from './artifacts.mjs';

export const dimensions=['happy','error','boundary','permission','state','concurrency','retry','integration','data','performance','compatibility'];
export function domainTemplate() {
 return {version:1,purpose:'',actors:[],scope:{in:[],out:[]},terms:[],facts:[],decisions:[],questions:[],rules:[],cases:[],dimensions:dimensions.map(id=>({id,status:'unreviewed',rationale:''}))};
}
export function domainProposals(stage,response,root=null){
 assert(!response.files.some(file=>file.path.toLowerCase()==='harness-spec/domain.json'),'Use validated top-level domain field for business records');
 if(response.domain===undefined)return response.files;
 assert(['discussion','requirements','design','tasks','analysis','planning'].includes(stage),'Domain updates belong to planning only; reopen planning for business changes');
 validateDomain(response.domain);
 if(root){const file=path.join(root,'harness-spec/domain.json');if(fs.existsSync(file))assertDomainContinuity(readJson(file),response.domain);}
 return [...response.files,{path:'harness-spec/domain.json',content:JSON.stringify(response.domain,null,2)}];
}
const normalized=value=>typeof value==='string'?value.trim().replace(/\s+/g,' '):JSON.stringify(value);
export class BusinessContinuityError extends Error {}
export function domainDelta(previous,next){
 validateDomain(previous);validateDomain(next);
 const changes=[];
 const changed=(group,id,before,after)=>{if(normalized(before)!==normalized(after))changes.push({group,id,before,after:after??null});};
 if(previous.purpose.trim())changed('purpose','purpose',previous.purpose,next.purpose);
 for(const group of ['actors','facts','rules','decisions','cases','questions'])for(const old of previous[group]){
  if(group==='decisions'&&old.status!=='confirmed')continue;
  const current=next[group].find(x=>x.id===old.id);
  if(!current){changes.push({group,id:old.id,before:old,after:null});continue;}
  const keys={actors:['description'],facts:['statement','source'],rules:['statement','source'],decisions:['statement','source','status'],cases:['given','when','then'],questions:['question']}[group];
  for(const key of keys)changed(group,old.id+'.'+key,old[key],current[key]);
  if(group==='rules')changed(group,old.id+'.actors',[...old.actors].sort(),[...current.actors].sort());
  if(group==='questions'&&old.blocking&&!current.blocking)changed(group,old.id+'.blocking',true,false);
  for(const key of group==='cases'?['rules','kinds']:[])
   for(const value of old[key])if(!current[key].includes(value))changes.push({group,id:old.id+'.'+key,before:value,after:null});
  if(group==='questions'&&old.resolution.trim())for(const key of ['resolution','source'])changed(group,old.id+'.'+key,old[key],current[key]);
 }
 for(const direction of ['in','out'])for(const item of previous.scope[direction])if(!next.scope[direction].some(x=>normalized(x)===normalized(item)))changes.push({group:'scope',id:direction,before:item,after:null});
 for(const term of previous.terms){const current=next.terms.find(x=>x.term===term.term);changed('terms',term.term,term.meaning,current?.meaning);}
 return changes;
}
export function assertDomainContinuity(previous,next){
 const changes=domainDelta(previous,next);
 if(changes.length)throw new BusinessContinuityError('Business continuity blocked: '+changes.map(c=>c.group+'/'+c.id).join(', ')+'. Preserve existing meaning and IDs; inspect domain diff and use explicit domain reconcile <candidate> <user-authorized impact reason> for intentional changes.');
 return next;
}
export function validateDomain(value) {
 assert(value && value.version===1,'Domain version must be 1');
 const string=(x,label)=>assert(typeof x==='string',label+' must be a string');
 const list=(x,label)=>assert(Array.isArray(x),label+' must be an array');
 string(value.purpose,'purpose');
 assert(value.scope && typeof value.scope==='object','scope required');
 for(const name of ['in','out']) {list(value.scope[name],'scope.'+name);value.scope[name].forEach(x=>string(x,'scope item'));}
 for(const name of ['actors','terms','facts','decisions','questions','rules','cases','dimensions']) list(value[name],name);
 for(const name of ['actors','facts','decisions','questions','rules','cases','dimensions']) {
  const ids=new Set();
  for(const item of value[name]) {assert(item && typeof item.id==='string' && /^[A-Za-z][\w-]*$/.test(item.id) && !ids.has(item.id),'Invalid/duplicate '+name+' ID');ids.add(item.id);}
 }
 value.actors.forEach(x=>string(x.description,'actor description'));
 value.terms.forEach(x=>{string(x.term,'term');string(x.meaning,'meaning');});
 for(const name of ['facts','decisions','rules']) for(const item of value[name]) {string(item.statement,'statement');string(item.source,'source');}
 value.decisions.forEach(x=>assert(['proposed','confirmed'].includes(x.status),'Decision status invalid'));
 value.questions.forEach(x=>{string(x.question,'question');assert(typeof x.blocking==='boolean','blocking must be boolean');string(x.resolution,'resolution');string(x.source,'source');});
 value.rules.forEach(x=>{list(x.actors,'rule actors');assert(x.actors.every(id=>value.actors.some(a=>a.id===id)),'Unknown actor');});
 for(const item of value.cases) {
  for(const key of ['given','when','then'])string(item[key],key);
  for(const key of ['rules','kinds','criteria','checks'])list(item[key],key);
  assert(item.rules.every(id=>value.rules.some(r=>r.id===id)),'Unknown rule');
  assert(item.kinds.every(id=>dimensions.includes(id)),'Unknown case dimension');
  assert(item.criteria.every(id=>typeof id==='string'&&/^AC-\d+$/.test(id)),'Invalid case criterion');
  assert(item.checks.every(id=>typeof id==='string'&&/^[\w-]+$/.test(id)),'Invalid case check');
 }
 value.dimensions.forEach(x=>{assert(dimensions.includes(x.id)&&['unreviewed','covered','na'].includes(x.status),'Invalid dimension');string(x.rationale,'dimension rationale');});
 return value;
}
export function inspectDomain(root,plan=null,required=false) {
 const file=path.join(root,'harness-spec/domain.json');
 if(!fs.existsSync(file))return {enabled:required,ready:!required,gaps:required?['Domain record missing']:[],cases:[],notice:'No claim of exhaustive business coverage'};
 const value=validateDomain(readJson(file)),gaps=[];
 const need=(ok,message)=>{if(!ok)gaps.push(message);};
 need(value.purpose.trim(),'Project purpose missing');
 need(value.actors.length,'Actors missing');
 need(value.scope.in.length,'In-scope behavior missing');
 need(value.scope.out.length,'Out-of-scope boundary missing');
 need(value.rules.length,'Business rules missing');
 for(const group of ['facts','decisions','rules'])for(const item of value[group]) {
  need(item.statement.trim(),group+' '+item.id+' empty');need(item.source.trim(),group+' '+item.id+' has no source');
  if(group==='decisions')need(item.status==='confirmed','Unconfirmed decision '+item.id);
 }
 for(const q of value.questions) if(q.blocking) {need(q.resolution.trim(),'Unresolved question '+q.id);if(q.resolution.trim())need(q.source.trim(),'Resolution has no source '+q.id);}
 for(const id of dimensions) {
  const item=value.dimensions.find(x=>x.id===id);
  need(item && item.status!=='unreviewed','Dimension not reviewed: '+id);
  if(item?.status==='na') {need(item.rationale.trim(),'N/A needs rationale: '+id);need(!value.cases.some(c=>c.kinds.includes(id)),'Dimension marked N/A but has cases: '+id);}
  if(item?.status==='covered')need(value.cases.some(c=>c.kinds.includes(id)),'Dimension has no case: '+id);
 }
 need(value.dimensions.find(x=>x.id==='happy')?.status==='covered','Happy path must be covered');
 for(const rule of value.rules) {need(rule.actors.length,'Rule has no actor: '+rule.id);need(value.cases.some(c=>c.rules.includes(rule.id)),'Rule has no case: '+rule.id);}
 for(const item of value.cases) {
  need(item.rules.length&&item.kinds.length,'Case has no rule/dimension: '+item.id);
  for(const key of ['given','when','then'])need(item[key].trim(),'Case '+item.id+' missing '+key);
  if(plan) {
   need(item.criteria.length&&item.checks.length,'Case has no AC/check mapping: '+item.id);
   need(item.criteria.every(id=>plan.trace.criteria.includes(id)),'Case references unknown AC: '+item.id);
   need(item.checks.every(id=>plan.checks.some(c=>c.id===id)),'Case references unknown check: '+item.id);
   need(item.criteria.every(ac=>item.checks.some(id=>plan.checks.find(c=>c.id===id)?.evidence?.tests.some(t=>t.cases?.includes(item.id)&&t.criteria.includes(ac)))),'Case has no named executable test binding: '+item.id);
   for(const id of item.criteria)need(plan.trace.coverage.some(row=>row.criterion===id&&item.checks.some(check=>row.checks.includes(check))),'Case contradicts AC/check trace: '+item.id+' '+id);
  }
 }
 return {enabled:true,ready:gaps.length===0,phase:plan?'mapped':'discovery',gaps,cases:value.cases,dimensions:value.dimensions,notice:'Structural coverage only; assertions and business completeness still require review'};
}
