import fs from 'node:fs';
import path from 'node:path';
import {assert,readJson,write,testDigest,digest} from './artifacts.mjs';

export function obligations(root){
 const file=path.join(root,'harness-spec/obligations.json');
 if(!fs.existsSync(file))return [];
 const data=readJson(file);assert(data.version===1&&Array.isArray(data.items),'Unsupported obligations registry');
 const ids=new Set();
 for(const item of data.items){assert(item&&typeof item.id==='string'&&!ids.has(item.id),'Duplicate obligation');ids.add(item.id);assert(['active','retired'].includes(item.status),'Invalid obligation status');assert(item.check&&Array.isArray(item.check.files)&&typeof item.testHash==='string','Invalid obligation check');if(item.status==='retired')assert(item.retirement?.reason?.trim(),'Retirement needs a reason');}
 return data.items;
}
export function inheritedChecks(root){
 return obligations(root).filter(x=>x.status==='active').map(x=>({...x.check,id:x.id,inherited:true}));
}
export function checkObligations(root){
 for(const item of obligations(root).filter(x=>x.status==='active'))assert(testDigest(root,[item.check])===item.testHash,'Inherited acceptance file changed: '+item.id+'. Restore it or explicitly retire the obligation during planning.');
}
export function carryObligations(root,checks,revision){
 const items=obligations(root);
 for(const check of checks){
   if(check.inherited)continue;
   const testHash=testDigest(root,[check]);
   const signature=digest(JSON.stringify({argv:check.argv,evidence:check.evidence,testHash}));
   if(items.some(x=>x.signature===signature&&x.status==='active'))continue;
   items.push({id:'accepted-'+digest(signature+revision).slice(0,20),status:'active',origin:revision,signature,testHash,check});
 }
 return {version:1,items};
}
export function retireObligation(root,id,reason){
 assert(reason?.trim(),'Retirement requires explicit impact rationale');
 const items=obligations(root),item=items.find(x=>x.id===id);assert(item&&item.status==='active','Active obligation not found');
 item.status='retired';item.retirement={reason,at:new Date().toISOString(),mechanism:'explicit-cli-action',identityVerified:false};
 write(path.join(root,'harness-spec/obligations.json'),JSON.stringify({version:1,items},null,2));return item;
}
