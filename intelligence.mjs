import fs from 'node:fs';
import {assert,digest,readJson,relativeFile,write} from './artifacts.mjs';

export const profileNames=['auto','quick','standard','deep'];
export function repairRoute(config,state,fallback){
  const stalls=state.repairProgress?.stalls||0;
  const escalation=(config.repairEscalation||[]).filter(r=>stalls>=r.afterStalls).sort((a,b)=>b.afterStalls-a.afterStalls)[0];
  return escalation?{agent:escalation.agent,model:escalation.model||null}:fallback;
}
export function workflowProfile(config={},domain=null,plan=null){
  const requested=config.profile||'standard';
  assert(profileNames.includes(requested),'Unknown workflow profile');
  const risks=[...new Set([...(domain?.cases||[]).flatMap(c=>c.kinds||[]),...(domain?.dimensions||[]).filter(d=>d.status==='covered').map(d=>d.id)])]
    .filter(k=>['permission','state','concurrency','retry','integration','data','performance','compatibility'].includes(k)).sort();
  const files=new Set((plan?.trace?.tasks||[]).flatMap(t=>t.files||[]));
  const large=files.size>=8||(plan?.trace?.tasks?.length||0)>=5;
  const minimum=risks.length||large?'deep':'quick';
  const effective=minimum==='deep'?'deep':requested==='auto'
    ?(plan&&files.size>0&&files.size<=2&&plan.trace.tasks.every(t=>t.files?.length)&&plan.trace.criteria.length<=2?'quick':'standard'):requested;
  return {requested,effective,risks,reason:minimum==='deep'?'Risk-bearing behavior or a large change requires deep review.':'Review depth follows the selected profile.',
    contextBudget:{quick:45000,standard:90000,deep:120000}[effective],
    instruction:{quick:'Keep artifacts concise. Retain explicit approval, all acceptance obligations and both reviews.',
      standard:'Use the normal planning, behavioral verification and two-review workflow.',
      deep:'Review cross-module effects and applicable permission, state, concurrency, retry, integration and data-loss paths. Check real assertions, cleanup and rollback evidence. Missing business decisions still require user input.'}[effective]};
}

// A source edit is not progress when the same behavioral failure survives it.
export function recordProgress(state,{taskId=null,checks=[],findings=[],sourceHash=null}={}){
  const failures=checks.filter(c=>c.code!==0||!c.evidence?.valid).map(c=>({
    id:c.id,timedOut:Boolean(c.timedOut),executionError:Boolean(c.error),
    tests:(c.evidence?.tests||[]).filter(t=>t.status!=='passed').map(t=>t.id).sort(),
    gaps:(c.evidence?.gaps||[]).slice().sort()
  })).sort((a,b)=>a.id.localeCompare(b.id));
  const normalized=findings.map(f=>typeof f==='string'?f:JSON.stringify(f)).map(f=>f.trim().replace(/\s+/g,' ')).sort();
  const signature=digest(JSON.stringify({failures,findings:normalized}));
  const prior=state.repairProgress?.taskId===taskId?state.repairProgress:{taskId,observations:[],stalls:0};
  const repeated=prior.observations.some(o=>o.signature===signature);
  const stalls=repeated?prior.stalls+1:0;
  const observation={signature,sourceHash,failedChecks:failures.length,findings:normalized.length};
  state.repairProgress={taskId,stalls,observations:[...prior.observations,observation].slice(-8),
    recommendation:stalls?'Repeated behavioral failure: reproduce the smallest failing case, state a new causal hypothesis, and inspect missing dependencies before another edit. Source churn is not evidence of progress.':'Use current failure evidence to form a causal hypothesis.'};
  state.noProgress=stalls;
  return state.repairProgress;
}

const learningFile=root=>relativeFile(root,'.harness/learning.json');
export function readLearning(root){
  const file=learningFile(root);
  if(!fs.existsSync(file))return {version:1,episodes:[]};
  const value=readJson(file);
  assert(value.version===1&&Array.isArray(value.episodes),'Unsupported learning record');
  return value;
}
export function captureEpisode(root,state,event){
  if(!['FAIL','BLOCKED','NO_PROGRESS','INVALID_RESPONSE','NEEDS_REPLAN','PLANNING_REPAIR'].includes(event.status)&&!(event.stage==='acceptance'&&event.status==='PASS'))return;
  const data=readLearning(root),task=state.taskRuns?.find(t=>t.status!=='accepted');
  const detail=String(event.detail||'').slice(0,3000);
  const episode={id:digest(JSON.stringify(event)).slice(0,24),at:event.at,stage:event.stage,status:event.status,
    taskId:task?.id||null,files:task?.files||[],agent:event.agent,model:event.model,
    detail,verifiedSourceHash:state.verifiedHash||null,metrics:{...state.metrics},
    failureSignature:state.repairProgress?.observations.at(-1)?.signature||null,feedback:[]};
  data.episodes.push(episode);
  // Feedback is explicitly curated; retain it ahead of unannotated observations.
  while(data.episodes.length>200){const i=data.episodes.findIndex(e=>!e.feedback?.length);data.episodes.splice(i<0?0:i,1);}
  write(learningFile(root),JSON.stringify(data,null,2));
}
export function addFeedback(root,id,note){
  assert(typeof note==='string'&&note.trim()&&note.length<=4000,'Feedback needs 1..4000 characters');
  const data=readLearning(root),episode=data.episodes.find(e=>e.id===id);
  assert(episode,'Unknown feedback episode');
  episode.feedback.push({at:new Date().toISOString(),note:note.trim(),mechanism:'explicit-cli-action',identityVerified:false});
  write(learningFile(root),JSON.stringify(data,null,2));return episode;
}
export function relevantLessons(root,{stage,files=[]}={}){
  return readLearning(root).episodes.filter(e=>e.feedback?.length&&(e.stage===stage||e.files?.some(f=>files.includes(f))))
    .slice(-3).map(e=>({episode:e.id,stage:e.stage,status:e.status,files:e.files,notes:e.feedback.map(f=>f.note)}));
}
export function evaluationCandidates(root){
  return {version:1,status:'proposed-not-validated',notice:'Feedback proposes evaluation cases; it is not an oracle or permission to change the contract.',
    cases:readLearning(root).episodes.filter(e=>e.feedback?.length).map(e=>({id:e.id,stage:e.stage,observedStatus:e.status,
      files:e.files,failureSignature:e.failureSignature,expectations:e.feedback.map(f=>f.note)}))};
}
