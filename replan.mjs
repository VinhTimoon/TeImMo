import fs from 'node:fs';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {assert,readJson,write,relativeFile} from './artifacts.mjs';
import {carryObligations} from './obligations.mjs';

export function planReviewContext(root,state){
 const history=state.history||[];
 const boundary=history.findLastIndex(item=>item.stage==='plan'&&item.status==='REOPENED');
 const lessons=history.slice(boundary+1).filter(item=>item.stage.startsWith('review-')&&item.status==='FAIL').slice(-12);
 const archives=history.filter(item=>item.stage==='plan'&&item.status==='REOPENED'&&/^replan-[a-f0-9-]{36}$/.test(item.detail));
 const superseded=[];
 for(const entry of archives){
  const file=relativeFile(root,`.harness/replans/${entry.detail}.json`);
  if(!fs.existsSync(file))continue;
  const prior=readJson(file).state;
  for(const record of prior?.regressionSupersessions||[])superseded.push({revision:entry.detail,reason:record.reason,original:prior.regressionChecks?.find(c=>c.id===record.from),replacement:prior.regressionChecks?.find(c=>c.id===record.to)});
 }
 return {lessons,superseded};
}

export function recoverReplan(root){
 const journal=relativeFile(root,'.harness/pending-replan.json');
 if(!fs.existsSync(journal))return false;
 const data=readJson(journal);
 assert(data.version===1&&/^replan-[a-f0-9-]{36}$/.test(data.id)&&data.state?.phase==='discussion'&&data.obligations?.version===1,'Invalid replan journal');
 // Fixed destinations and idempotent writes permit recovery after any write boundary.
 for(const [name,value] of [[`.harness/replans/${data.id}.json`,data.archive],['harness-spec/obligations.json',data.obligations],['.harness/state.json',data.state]])write(relativeFile(root,name),JSON.stringify(value,null,2));
 fs.unlinkSync(journal);return true;
}

export function reopenPlan(root,state,checks){
 const id='replan-'+randomUUID(),at=new Date().toISOString();
 const documents={};
 const spec=relativeFile(root,'harness-spec');
 for(const name of fs.readdirSync(spec)){
  const file=relativeFile(root,'harness-spec/'+name);
  if(fs.lstatSync(file).isFile())documents[name]=fs.readFileSync(file,'utf8');
 }
 const tests={};
 for(const file of new Set(checks.flatMap(check=>check.files)))tests[file]=fs.readFileSync(relativeFile(root,file),'utf8');
 const next=structuredClone(state);
 Object.assign(next,{phase:'discussion',status:'REOPENED',contractHash:null,testsHash:null,taskRuns:null,approvalReceipt:null,verifiedHash:null,verifiedEnvironmentHash:null,regressionChecks:[],regressionSupersessions:[],regressionHash:null,findings:[],checks:[],contextCarry:null,noProgress:0});
 delete next.repairProgress;
 delete next.workflowProfile;
 delete next.smallPlan;
 next.history.push({at,stage:'plan',status:'REOPENED',detail:id});
 const data={version:1,id,archive:{state:structuredClone(state),documents,tests},obligations:carryObligations(root,checks,id),state:next};
 write(relativeFile(root,'.harness/pending-replan.json'),JSON.stringify(data,null,2));
 recoverReplan(root);return next;
}
