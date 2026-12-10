import fs from 'node:fs';
import {assert,relativeFile,readJson} from './artifacts.mjs';
import {validateDomain} from './domain.mjs';

const string={type:'string'},boolean={type:'boolean'},array=items=>({type:'array',items});
const object=properties=>({type:'object',properties,required:Object.keys(properties),additionalProperties:false});
const strings=array(string),statement={id:string,statement:string,source:string};
const businessSchema=object({version:{type:'integer',enum:[1]},purpose:string,actors:array(object({id:string,description:string})),scope:object({in:strings,out:strings}),
 terms:array(object({term:string,meaning:string})),facts:array(object(statement)),decisions:array(object({...statement,status:{type:'string',enum:['proposed','confirmed']}})),
 questions:array(object({id:string,question:string,blocking:boolean,resolution:string,source:string})),rules:array(object({...statement,actors:strings})),
 cases:array(object({id:string,rules:strings,kinds:strings,given:string,when:string,then:string,criteria:strings,checks:strings})),
 dimensions:array(object({id:string,status:{type:'string',enum:['unreviewed','covered','na']},rationale:string}))});
export const smallPlanSchema=object({summary:string,ready:boolean,approved:boolean,questions:strings,findings:strings,
 files:array(object({path:string,content:string})),checks:array(object({id:string,argv:strings,files:strings,timeoutMs:{type:'integer'},
  evidence:object({format:{type:'string',enum:['node-tap','json']},tests:array(object({id:string,name:string,criteria:strings,cases:strings}))})})),
 domain:{anyOf:[businessSchema,{type:'null'}]},contextRequests:array(object({path:string,startLine:{type:'integer'},count:{type:'integer'}}))});

export const smallPlanInstruction=`Plan one small change to EXISTING source, from the explicit request and exact file scope below. Do not implement. Combine clarification, design and executable test planning in this single response; keep design under 150 words. If consequential business decisions are missing, return ready:false, questions:[...], files:[]; never invent policies.
Otherwise return ready:true, questions:[], approved:true, findings:[], summary, checks:[...], domain:<complete version-1 domain>, files:[{path:"harness-spec/design.md",content:"concise concrete interfaces/module responsibilities and failure strategy"},{path:"tests/additional/...",content:"real executable acceptance tests"}]. The controller creates brief, exact original requirements, one bounded task and traceability; do not return those files. Checks execute with cwd=repository root; configure Python import paths in tests when necessary.
Retain all original AC IDs. Reuse existing public checks where useful, but add focused tests for missing observable behavior, boundaries, authorization, failures and state/concurrency/retry/data paths required by the request. Every AC needs an executable named test. Each check: {id,argv:[...],files:[runner AND local assertions/helpers],timeoutMs:20000,evidence:{format:"node-tap"|"json",tests:[{id,name,criteria:["AC-01"],cases:["C-01"]}]}}. Flat node:test TAP: argv ["node","--test","--test-reporter=tap","tests/additional/acceptance.mjs"]. Other languages: emit exactly one JSON line {teimmoEvidence:1,tests:[{id,status:"passed"|"failed"|"skipped"}]}; exit nonzero on assertion failures. Use python -B if appropriate. Never replace existing tests. Register resource cleanup before assertions. Avoid huge duplicated suites; one focused file and a single task are sufficient when they verify the full bounded change.
Domain schema: {version:1,purpose,actors:[{id,description}],scope:{in:[],out:[]},terms:[{term,meaning}],facts:[{id,statement,source}],decisions:[{id,statement,source,status:"confirmed"|"proposed"}],questions:[{id,question,blocking,resolution,source}],rules:[{id,statement,source,actors:[actor IDs]}],cases:[{id,rules:[rule IDs],kinds:[dimension IDs],given,when,then,criteria:[AC IDs],checks:[check IDs]}],dimensions:[{id,status:"covered"|"na"|"unreviewed",rationale}]}. Use empty arrays when no terms/facts/decisions/questions are needed; do not invent vocabulary or repeat all requirements as facts. Examine all dimensions: happy,error,boundary,permission,state,concurrency,retry,integration,data,performance,compatibility. Covered needs a linked case; na needs a request-specific reason. Map every case/AC to matching checks.evidence.tests cases/criteria. Cite request sections or inspected source, preserve established IDs/meaning; unresolved blocking questions must stop. Keep the domain concise: use one rule/case per original AC where sufficient, not an exhaustive prose expansion. Business coverage remains structurally validated and independently reviewed after implementation.`;

export function smallRequest(root,value){
 assert(value&&typeof value.request==='string'&&value.request.trim()&&value.request.length<=16000,'Small planning needs an explicit request of at most 16000 characters');
 assert(Array.isArray(value.files)&&value.files.length>0&&value.files.length<=5&&new Set(value.files).size===value.files.length,'Small planning needs 1..5 unique existing product files');
 let bytes=0;
 for(const name of value.files){
  assert(typeof name==='string'&&!/^(?:harness-spec|tests|acceptance|\.[^/]+)(?:\/|$)/i.test(name),'Small planning scope must contain ordinary product source');
  const file=relativeFile(root,name),stat=fs.statSync(file);assert(stat.isFile(),'Small planning requires existing source');bytes+=stat.size;
  assert(!fs.readFileSync(file).includes(0),'Small planning requires text source');
 }
 assert(bytes<=120000,'Small change source exceeds 120000 bytes; use normal planning');
 const criteria=[...new Set(value.request.match(/\bAC-\d+\b/g)||[])];
 assert(criteria.length>0&&criteria.length<=8,'Small planning needs 1..8 explicit AC-number criteria');
 const file=relativeFile(root,'harness-spec/domain.json');
 if(fs.existsSync(file)){
  const d=validateDomain(readJson(file));
  assert(!d.questions.some(q=>q.blocking&&!q.resolution.trim())&&!d.decisions.some(d=>d.status==='proposed'),'Resolve blocking business decisions before small planning');
 }
 return {version:1,request:value.request.trim(),files:value.files,criteria};
}

export function materializeSmallPlan(root,request,response){
 assert(response.ready===true&&response.approved===true&&Array.isArray(response.questions)&&!response.questions.length&&Array.isArray(response.findings)&&!response.findings.length,'Small plan requires resolved questions and explicit readiness');
 assert(Array.isArray(response.checks)&&response.checks.length,'Small plan needs executable checks');
 assert(response.domain,'Small plan needs a sourced business record');validateDomain(response.domain);
 const checkIds=response.checks.map(c=>c.id);
 for(const check of response.checks)for(const test of check.evidence?.tests||[])assert(test.criteria.every(ac=>request.criteria.includes(ac)),'Small plan cannot invent ACs');
 for(const file of response.files){
  assert(file.path==='harness-spec/design.md'||file.path.startsWith('tests/')||file.path.startsWith('acceptance/'),'Small planner cannot change product or generated contract files');
  if(file.path!=='harness-spec/design.md')assert(!fs.existsSync(relativeFile(root,file.path))||fs.readFileSync(relativeFile(root,file.path),'utf8')===file.content,'Use a new acceptance test file; preserve existing tests');
 }
 const trace={criteria:request.criteria,tasks:[{id:'T-01',criteria:request.criteria,dependsOn:[],files:request.files,checks:checkIds}],coverage:request.criteria.map(criterion=>({criterion,checks:response.checks.filter(c=>c.evidence?.tests.some(t=>t.criteria.includes(criterion))).map(c=>c.id)}))};
 return {...response,files:[...response.files,
  {path:'harness-spec/brief.md',content:'# Bounded change\n\n'+request.request},
  {path:'harness-spec/requirements.md',content:request.request},
  {path:'harness-spec/tasks.md',content:'# Bounded task\n\nT-01 Implement '+request.criteria.join(', ')+'.\nFiles: '+request.files.join(', ')+'.\nChecks: '+checkIds.join(', ')+'. Preserve existing interfaces and frozen tests.'},
  {path:'harness-spec/checks.json',content:JSON.stringify(response.checks,null,2)},
  {path:'harness-spec/traceability.json',content:JSON.stringify(trace,null,2)},
  {path:'harness-spec/analysis.md',content:'# Planning assessment\n\n'+response.summary+'\n\nBounded single-pass planning; deterministic AC/domain mappings must pass before approval. Independent specification and quality reviews follow actual execution.'}
 ]};
}
