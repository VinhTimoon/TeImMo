import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {assert,digest,inventory,relativeFile,write} from '../artifacts.mjs';
import {execute} from '../runtime.mjs';
import {parseEvidence} from '../evidence.mjs';

const ignored=name=>/(^|\/)(\.git|\.harness|\.cache|node_modules|\.agents|\.codex|\.aws|\.ssh)(\/|$)|(^|\/)\.env(?:\.|$)|(^|\/)(\.npmrc|\.netrc|id_rsa|id_ed25519|id_ecdsa|id_dsa)$|\.(pem|key|p12|pfx)$/i.test(name);
const inside=(parent,child)=>{const rel=path.relative(parent,child);return !rel||!rel.startsWith('..'+path.sep)&&rel!=='..'&&!path.isAbsolute(rel);};
function sourceFiles(project){
 return inventory(project).filter(n=>!ignored(n)).map(name=>{
  const file=relativeFile(project,name);assert(fs.statSync(file).isFile(),'Benchmark sources must be ordinary files');
  return {name,bytes:fs.readFileSync(file),mode:fs.statSync(file).mode};
 });
}
const expand=(argv,values)=>argv.map(arg=>arg.replace(/\{(node|workspace|promptFile|prompt|task)\}/g,(_,k)=>values[k]));
function argv(value,label){assert(Array.isArray(value)&&value.length&&value.every(x=>typeof x==='string'&&x),'Invalid '+label+' argv');return value;}
const fileHashes=files=>files.map(file=>{assert(fs.lstatSync(file).isFile(),'Oracle inputs must be ordinary files');return [file,digest(fs.readFileSync(file))];});
const oracleUnchanged=task=>{try{return JSON.stringify(fileHashes(task.oracleFiles))===JSON.stringify(task.oracleHashes);}catch{return false;}};
function claim(stdout,workspace){
 const markers=stdout.split(/\r?\n/).flatMap(line=>{try{const x=JSON.parse(line);return x.teimmoBenchmark===1?[x]:[];}catch{return [];}});
 if(markers.length===1&&typeof markers[0].claimedComplete==='boolean')return markers[0].claimedComplete;
 try{const state=relativeFile(workspace,'.harness/state.json');if(fs.existsSync(state)){const s=JSON.parse(fs.readFileSync(state));return s.phase==='complete'&&s.status==='PASS';}}catch{}
 return null;
}
export function summarizeTrials(trials){
 const groups=Object.create(null);
 for(const trial of trials){
  const group=groups[trial.configuration]||={trials:0,accepted:0,claimedComplete:0,evaluatedClaims:0,unverifiedClaims:0,falseAcceptances:0,blocked:0,agentMs:0};
  group.trials++;group.accepted+=Number(trial.accepted);group.claimedComplete+=Number(trial.claimedComplete===true);
  group.evaluatedClaims+=Number(trial.claimedComplete===true&&trial.oracleVerdict!=='unavailable');
  group.unverifiedClaims+=Number(trial.claimedComplete===true&&trial.oracleVerdict==='unavailable');
  group.falseAcceptances+=Number(trial.claimedComplete===true&&trial.oracleVerdict==='failed');group.blocked+=Number(Boolean(trial.blocked));group.agentMs+=trial.agent.durationMs;
 }
 for(const group of Object.values(groups)){group.acceptanceRate=group.accepted/group.trials;group.falseAcceptanceRate=group.evaluatedClaims?group.falseAcceptances/group.evaluatedClaims:null;}
 return groups;
}
export async function runBenchmark(protocol,{baseDir=process.cwd(),output=null,workRoot=os.tmpdir()}={}){
 assert(protocol.version===1,'Benchmark protocol version must be 1');
 const repetitions=protocol.repetitions??3;
 assert(Number.isInteger(repetitions)&&repetitions>=1&&repetitions<=10,'Repetitions must be 1..10');
 assert(Array.isArray(protocol.configurations)&&protocol.configurations.length,'Benchmark configurations required');
 assert(Array.isArray(protocol.tasks)&&protocol.tasks.length,'Benchmark tasks required');
 assert(protocol.tasks.length*protocol.configurations.length*repetitions<=1000,'Benchmark exceeds 1000 trials');
 const ids=items=>{const seen=new Set();for(const item of items){assert(typeof item.id==='string'&&/^[\w-]+$/.test(item.id)&&!seen.has(item.id),'Unique safe benchmark IDs required');seen.add(item.id);}};
 ids(protocol.configurations);ids(protocol.tasks);
 const timeoutMs=protocol.timeoutMs??120000;
 assert(Number.isInteger(timeoutMs)&&timeoutMs>0&&timeoutMs<=3600000,'Benchmark timeout must be 1..3600000');
 for(const cfg of protocol.configurations)argv(cfg.argv,'configuration');
 const tasks=protocol.tasks.map(task=>{
  assert(typeof task.prompt==='string'&&task.prompt.trim(),'Task prompt required');
  const project=fs.realpathSync(path.resolve(baseDir,task.project));
  assert(fs.statSync(project).isDirectory(),'Task project directory required');
  argv(task.oracle?.argv,'oracle');
  assert(Array.isArray(task.oracle.files)&&task.oracle.files.length,'Declare immutable oracle and helper files');
  const oracleFiles=task.oracle.files.map(f=>fs.realpathSync(path.resolve(baseDir,f)));
  assert(oracleFiles.every(f=>!inside(project,f)),'Independent oracle must be outside product snapshot');
  assert(Array.isArray(task.oracle.tests)&&task.oracle.tests.length&&new Set(task.oracle.tests).size===task.oracle.tests.length&&task.oracle.tests.every(id=>typeof id==='string'&&id),'Oracle needs unique named test IDs');
  const files=sourceFiles(project);assert(files.length,'Task project cannot be empty');
  return {...task,project,files,sourceHash:digest(files.map(f=>f.name+':'+digest(f.bytes)).join('\n')),oracleFiles,oracleHashes:fileHashes(oracleFiles)};
 });
 const trials=[],directory=fs.mkdtempSync(path.join(workRoot,'teimmo-benchmark-'));
 const result={version:1,startedAt:new Date().toISOString(),protocolHash:digest(JSON.stringify(protocol)),environment:{node:process.version,platform:process.platform,arch:process.arch},
  configurationMetadata:protocol.configurations.map(c=>({id:c.id,metadata:c.metadata||null})),directory,trials,summary:{},
  limitations:['Oracle separation is logical; configure an actual host sandbox for untrusted agents.','No statistical superiority is inferred from fixture trials.','Tokens, monetary cost and human effort are unknown unless separately measured.'],tokens:null,cost:null,humanMinutes:null};
 const persist=()=>{result.summary=summarizeTrials(trials);if(output)write(output,JSON.stringify(result,null,2));};
 persist();
 for(let repetition=0;repetition<repetitions;repetition++)for(const task of tasks){
  // Rotate configuration order, retaining paired tasks and the exact frozen source.
  const configs=protocol.configurations.map((_,i)=>protocol.configurations[(i+repetition)%protocol.configurations.length]);
  for(const cfg of configs){
   const trialDir=path.join(directory,task.id+'-'+repetition+'-'+cfg.id),workspace=path.join(trialDir,'project');fs.mkdirSync(workspace,{recursive:true});
   for(const file of task.files){const target=relativeFile(workspace,file.name);write(target,file.bytes);fs.chmodSync(target,file.mode);}
   const promptFile=path.join(trialDir,'prompt.txt');write(promptFile,task.prompt);
   const values={node:process.execPath,workspace,promptFile,prompt:task.prompt,task:task.id};
   assert(oracleUnchanged(task),'Oracle changed before trial');
   const agent=await execute(expand(cfg.argv,values),timeoutMs,path.join(trialDir,'agent.log'),workspace);
   const stdout=fs.readFileSync(path.resolve(workspace,agent.stdout),'utf8');
   const unchanged=oracleUnchanged(task);
   let oracle={valid:false,gaps:['Oracle was modified by trial'],tests:[]},oracleExecution=null;
   if(unchanged){
    oracleExecution=await execute(expand(task.oracle.argv,values),timeoutMs,path.join(trialDir,'oracle.log'),trialDir);
    if(!oracleExecution.error&&!oracleExecution.timedOut){
     oracle=parseEvidence({evidence:{format:'json',tests:task.oracle.tests.map(id=>({id,name:id,criteria:['AC-01']}))}},fs.readFileSync(path.resolve(trialDir,oracleExecution.stdout),'utf8'));
    }else oracle={valid:false,gaps:['Independent oracle execution failed'],tests:[]};
    if(!oracleUnchanged(task))oracle={valid:false,gaps:['Oracle changed during execution'],tests:[]};
   }
   const structuredFailure=oracle.tests?.length===task.oracle.tests.length&&oracle.tests.every(t=>['passed','failed'].includes(t.status))&&oracle.tests.some(t=>t.status==='failed')&&oracle.gaps.every(g=>/^(Required test not passed:|Test not passed:)/.test(g));
   const oracleVerdict=oracle.valid&&oracleExecution?.code===0?'passed':structuredFailure?'failed':'unavailable';
   const blocked=agent.error||agent.timedOut||agent.code!==0?'agent-execution':!unchanged?'oracle-integrity':oracleVerdict==='unavailable'?'oracle-execution-or-evidence':null;
   trials.push({task:task.id,configuration:cfg.id,repetition:repetition+1,sourceHash:task.sourceHash,oracleHashes:task.oracleHashes,workspace,
    claimedComplete:claim(stdout,workspace),accepted:!blocked&&agent.code===0&&oracleVerdict==='passed',blocked,agent,oracle,oracleVerdict,oracleExecution,tokens:null,cost:null,humanMinutes:null});
   persist();
  }
 }
 result.completedAt=new Date().toISOString();persist();return result;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{
  assert(process.argv[2],'Use node scripts/agent-benchmark.mjs <protocol.json> [results.json]');
  const file=path.resolve(process.argv[2]),protocol=JSON.parse(fs.readFileSync(file,'utf8'));
  const result=await runBenchmark(protocol,{baseDir:path.dirname(file),output:path.resolve(process.argv[3]||'reports/agent-benchmark.json')});
  console.log(JSON.stringify({summary:result.summary,directory:result.directory},null,2));
  if(result.trials.some(t=>t.blocked))process.exitCode=1;
 }catch(error){console.error(error.message);process.exitCode=1;}
}
