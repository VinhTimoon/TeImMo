import {assert,digest} from './artifacts.mjs';
import path from 'node:path';

export function deriveRegressionCommand(base,file){
 assert(base,'Unknown base check');
 const entries=base.files.filter(name=>base.argv.includes(name));
 if(entries.length===1)return {argv:base.argv.map(arg=>arg===entries[0]?file:arg),entry:entries[0]};
 const runner=base.argv.findIndex(arg=>path.basename(arg)==='unittest_evidence.py');
 const pattern=base.argv.indexOf('--pattern');
 const directory=base.argv[runner+1];
 if(runner>=0&&pattern>runner+1&&directory&&base.argv[pattern+1]){
  const entry=path.posix.join(directory.replaceAll('\\','/'),base.argv[pattern+1]);
  assert(base.files.includes(entry),'Unittest pattern must name one frozen test file');
  const argv=[...base.argv];argv[runner+1]=path.posix.dirname(file);argv[pattern+1]=path.posix.basename(file);
  return {argv,entry};
 }
 throw new Error('Base check must name exactly one test entrypoint in argv');
}

export function activeRegressionChecks(state) {
  const checks=state.regressionChecks||[];
  const superseded=new Set((state.regressionSupersessions||[]).map(item=>item.from));
  return checks.filter(check=>!superseded.has(check.id));
}

export function carryableChecks(state,checks){
  validateRegressionSupersessions(state);
  const retired=new Set((state.regressionSupersessions||[]).map(item=>item.from));
  return checks.filter(check=>!retired.has(check.id));
}

export function validateRegressionSupersessions(state) {
  const checks=state.regressionChecks||[];
  const byId=new Map(checks.map(check=>[check.id,check]));
  const entries=state.regressionSupersessions||[];
  assert(Array.isArray(entries),'Invalid regression supersession record');
  const seen=new Set();
  for(const item of entries){
    assert(item&&typeof item==='object'&&typeof item.from==='string'&&typeof item.to==='string'&&typeof item.reason==='string'&&item.reason.trim().length>=20,'Invalid regression supersession');
    assert(!seen.has(item.from),'Regression superseded twice: '+item.from);seen.add(item.from);
    const from=byId.get(item.from),to=byId.get(item.to);
    assert(from&&to&&from.id!==to.id,'Supersession requires two registered regression checks');
    assert(!entries.some(other=>other.from===item.to),'Replacement regression cannot also be superseded');
    assert(from.criteria.every(id=>to.criteria.includes(id)),'Replacement must cover every original criterion');
    assert(item.fromDigest===digest(JSON.stringify(from))&&item.toDigest===digest(JSON.stringify(to)),'Regression supersession points to changed check metadata');
  }
  return entries;
}

export function supersedeRegression(state,fromId,toId,reason,sourceHash){
  assert(typeof reason==='string'&&reason.trim().length>=20,'Explain precisely why the original check is vacuous');
  validateRegressionSupersessions(state);
  assert(!state.regressionSupersessions?.some(item=>item.from===fromId),'Regression already superseded');
  const from=state.regressionChecks?.find(check=>check.id===fromId),to=state.regressionChecks?.find(check=>check.id===toId);
  assert(from&&to&&fromId!==toId,'Supersession requires two registered regression checks');
  assert(from.criteria.every(id=>to.criteria.includes(id)),'Replacement must cover every original criterion');
  assert(!state.regressionSupersessions?.some(item=>item.from===toId),'Replacement is already superseded');
  assert(state.verifiedHash===sourceHash,'Run verification on unchanged source before superseding');
  const result=state.checks?.find(check=>check.id===toId);
  assert(result&&result.code===0&&result.evidence?.valid===true&&result.evidence?.tests?.length>0,'Replacement must have passing named evidence');
  const entry={from:fromId,to:toId,reason:reason.trim(),at:new Date().toISOString(),mechanism:'explicit-cli-action',identityVerified:false,fromDigest:digest(JSON.stringify(from)),toDigest:digest(JSON.stringify(to)),sourceHash};
  state.regressionSupersessions=[...(state.regressionSupersessions||[]),entry];
  validateRegressionSupersessions(state);
  return entry;
}
