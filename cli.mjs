#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import {isDeepStrictEqual} from 'node:util';
import { analyze, applyFiles, assert, contractDigest, digest, inventory, readJson, recoverWrites, relativeFile, snapshot, testDigest, write } from './artifacts.mjs';
import { agentCommand, invoke, ResponseProtocolError } from './runtime.mjs';
export { agentCommand, execute } from './runtime.mjs';
import { execute } from './runtime.mjs';
import {domainTemplate,validateDomain,inspectDomain,domainProposals,domainDelta,assertDomainContinuity,BusinessContinuityError} from './domain.mjs';
import {installSkills,skillNames} from './skillpack.mjs';
import {evidenceFor,environmentFingerprint,validateEvidence} from './evidence.mjs';
import {buildContext,readSource,searchSources} from './context.mjs';
import {workflowProfile,profileNames,repairRoute,recordProgress,captureEpisode,readLearning,addFeedback,relevantLessons,evaluationCandidates} from './intelligence.mjs';
import {obligations,inheritedChecks,checkObligations,carryObligations,retireObligation} from './obligations.mjs';
import {activeRegressionChecks,carryableChecks,validateRegressionSupersessions,supersedeRegression,deriveRegressionCommand} from './regression-supersession.mjs';
import {reopenPlan,recoverReplan,planReviewContext} from './replan.mjs';
import {workspaceGuide} from './workspace-layout.mjs';
import {smallRequest,smallPlanInstruction,smallPlanSchema,materializeSmallPlan} from './small-plan.mjs';

const root = process.cwd();
const home = path.join(root, '.harness');
const spec = path.join(root, 'harness-spec');
const stateFile = path.join(home, 'state.json');
const discoveryPlaceholder='# Discovery\n\nNo product idea has been supplied. Ask the user through brainstorm before defining product scope or business decisions.\n';
const stages = ['discussion', 'requirements', 'design', 'tasks', 'analysis', 'approval', 'implementation', 'verification', 'review-spec', 'review-quality', 'complete'];
const instructions = {
  discussion: 'Discuss the idea. Identify users, problem, alternatives, smallest useful MVP and assumptions. Ask up to 3 consequential unanswered questions. If user decisions suffice, set ready=true and questions=[]. Write ONLY harness-spec/brief.md. Do not implement.',
  requirements: 'Write ONLY harness-spec/requirements.md. Define measurable criteria named AC-01, AC-02 etc, including edge cases. Use the conversation as context, not as permission to skip ahead to implementation.',
  design: 'Write ONLY harness-spec/design.md. Specify components, interfaces, chosen toolchain, compatibility and failure behavior. Consider existing source. Follow project instructions and supplied standards.',
  tasks: 'Write harness-spec/tasks.md with task IDs T-01 etc and criterion references. Create executable acceptance tests in NEW files under tests/ or acceptance/. Write harness-spec/checks.json as [{"id":"check-1","argv":["python","-B","tests/acceptance.py"],"files":["tests/acceptance.py"],"timeoutMs":60000}]. Cover every AC with real assertions. Test imports must work when launched with cwd=repo root; configure import path inside the test when needed. Use -B for Python. Do not implement product source. Avoid generated outputs outside ignored folders.',
  analysis: 'Review requirements, design, tasks and checks for contradictions or missing coverage. Write ONLY harness-spec/analysis.md and harness-spec/traceability.json. JSON shape {"criteria":["AC-01"],"tasks":[{"id":"T-01","criteria":["AC-01"],"dependsOn":[]}],"coverage":[{"criterion":"AC-01","checks":["check-1"]}]}. Include every AC and every task. Set approved=false and provide findings if the plan has substantive gaps, otherwise approved=true and findings=[].',
  implementation: 'Implement the approved tasks in dependency order. Propose only product files. Preserve harness-spec and acceptance tests. Include suitable implementation tests if useful. Never claim runtime success; the harness executes the checks. Return full contents of changed files.',
  repair: 'Diagnose the failure evidence and reviewer findings, then fix product code. Preserve frozen requirements, tasks and acceptance files. For missing regression coverage, create NEW test files and include regressionTests:[{baseCheck:"existing-check-id",file:"tests/new_regression.py",criteria:["AC-01"]}] in your JSON. The runner derives the invocation from the approved base check by replacing its test-file argument. Include the new test contents in files. Use this for adding coverage without changing existing acceptance tests. If the original contract itself is incorrect, request replan in summary. Return full contents of changed product files.',
  'review-spec': 'Review specification compliance using the source and actual test results. Check every AC, missing behavior, scope expansion and vacuous tests. Return no files, approved boolean and findings array. Include concrete file references and affected AC in findings. This is a fresh review invocation.',
  'review-quality': 'Review maintainability, error handling, regressions, portability and test quality. Evaluate source directly. Return no files, approved boolean and findings array. Raise actionable defects with file references. This is a fresh review invocation.'
};
for(const stage of Object.keys(instructions))instructions[stage]+=' Follow the workspace map: '+workspaceGuide;
instructions.design+=' Include a concrete product file tree and explain module responsibilities. Follow existing repo/toolchain conventions; do not create generic stage folders inside product code. Tasks and checks must use the same paths.';
instructions.tasks += ' Every behavioral check MUST declare evidence:{format:"node-tap",tests:[{id:"test-1",name:"exact top-level node:test name",criteria:["AC-01"],cases:["C-01"]}]}; use node --test --test-reporter=tap tests/file.mjs with flat named tests and real assertions. For other languages use evidence format "json" and emit one JSON line {teimmoEvidence:1,tests:[{id:"test-1",status:"passed"|"failed"|"skipped"}]}. Generic lint/build checks use kind:"command",purpose:"..." and cannot cover AC. Each task must have independently executable checks; keep test names stable. Use NEW filenames, including after a change. Inherited tests remain mandatory.';
instructions.analysis += ' Each task additionally needs files:["exact/product/path"] and checks:["check-1"] for bounded task execution. Each AC and domain case must bind to named tests through evidence.tests criteria/cases. Do not call generic command results business verification. Re-evaluate prior findings against CURRENT artifacts; resolved findings are history, not a new blocker. All authored documents must agree on scope.';
instructions.requirements += ' Specify observable product behavior. Evidence metadata belongs in checks.json; do not require a duplicate product test file or metadata strings embedded in product code.';
instructions.design += ' For a new project, define concrete product filenames, exported interfaces, HTTP routes/request/response shapes and startup/storage lifecycle needed by acceptance tests. These technical interfaces are design decisions you must make and document before implementation; they do not require nonexistent product code. Do not leave every source path as optional recommendations. Preserve existing interfaces when supplied.';
instructions.tasks += ' On a new project no product implementation exists yet. Author real executable behavioral tests against the concrete interface chosen in design, and declare future product files for later implementation. Missing future source/package files are expected, not a blocker. Do not request implementation before writing tests. If design has an interface gap, choose a small concrete technical interface consistent with confirmed requirements and record it in tasks.md. Never invent business policy or weaken assertions.';
instructions.tasks += ' Execute the acceptance suite directly. Do not use source substring checks for AC IDs as evidence of product behavior, or create a redundant test suite that the approved command never executes.';
instructions.tasks += ' Choose a command native to the product language; the Python example is not mandatory. Every check.files must include its runner AND all local assertion/helper/fixture files it invokes. Partition checks by task using separate files or exact test-name filters, so an early task does not need future task behavior. Keep a final full-suite check if useful. A missing frozen test dependency is rejected.';
instructions.analysis += ' If only technical alignment needs correction, return replanStage:"design" or "tasks" with concrete findings; the bounded planner reruns that stage onward. Do not use this to invent business decisions or resolve unanswered user questions. Include all local test files in check.files and verify independently executable task scopes. If the issue needs user intent, omit replanStage and stop for a decision.';
instructions.tasks += ' Register server/process/temp-resource cleanup immediately after acquisition and before the first assertion or request that may throw. A failing assertion must still close every listener/child process; use try/finally or early t.after hooks. Tests must exit nonzero on product defects rather than hang. Restart tests must clean up the current instance even if the first request fails.';
instructions.analysis += ' Deterministic business-gate findings are authoritative structural gaps. Correct case/dimension/AC/check mappings in top-level domain using existing assertions and confirmed facts. Do not invent facts, erase cases, or mark a relevant dimension N/A merely to silence a gap; stop for unresolved user decisions.';
instructions.repair += ' Each regressionTests item also needs evidence with its NEW named tests, format, criteria and case IDs. Do not copy names from base tests if the new test has different names.';
instructions.repair += ' Added tests must assert confirmed observable requirements, not introduce new platform exclusions or require a particular implementation API. If requirements conflict, request replan with the conflicting criteria instead of freezing a new policy in a regression test.';
for(const key of Object.keys(instructions))instructions[key]+=' If essential source is missing/partial, return files:[] and contextRequests:[{path:"relative/file",startLine:1,count:120}] instead of guessing. At most 3 ranges per request.';
for(const stage of ['discussion','requirements','design','tasks','analysis'])instructions[stage]+=' When harness-spec/domain.json is supplied, return its COMPLETE updated object in top-level domain (not files). Preserve version1 and stable IDs. Fields: purpose; actors[{id,description}]; scope{in:[],out:[]}; terms[{term,meaning}]; facts/decisions/rules use statement and source pointing to actual conversation; decisions status proposed|confirmed, rules actors:[actor IDs]; questions[{id,question,blocking,resolution,source}]; cases[{id,rules:[rule IDs],kinds:[dimension IDs],given,when,then,criteria:[AC IDs],checks:[check IDs]}]; dimensions[{id,status:unreviewed|covered|na,rationale}]. Dimensions happy,error,boundary,permission,state,concurrency,retry,integration,data,performance,compatibility must all be examined proportionally. Do not invent a user answer: unresolved questions retain empty resolution/source; proposed decisions remain proposed. Record confirmed facts from conversation. Unknowns should stop discovery for questions, not be marked na. Case mappings may be empty during discussion; tasks must bind each case in checks.json evidence.tests cases/criteria, analysis maps domain cases to the actual generated AC/check IDs. This domain field is the only exception to the stage file list; implementation/review may never return it.';
instructions.planning=smallPlanInstruction+' If essential source is partial, return files:[] and contextRequests:[{path,startLine,count}] instead of guessing (at most three ranges).';
class PauseRequested extends Error {}
class BudgetReached extends Error {}
let runStarted=Date.now(),runCalls=0;
function enforceBudget(state){
 const cfg=config();
 if(runCalls >= (cfg.maxCallsPerRun??30)||Date.now()-runStarted >= (cfg.maxRunMs??1800000)){event(state,'loop','BUDGET_EXHAUSTED','Per-run call/time budget reached; resume explicitly.');throw new BudgetReached('Run budget exhausted');}
}
function allChecks(state){const checks=[...analyze(root).checks,...(state.regressionChecks||[]),...inheritedChecks(root)];assert(new Set(checks.map(c=>c.id)).size===checks.length,'Check IDs collide with inherited/regression checks');return checks;}
function currentTask(state){return state.taskRuns?.find(t=>t.status!=='accepted')||null;}
function freshness(state){return state.sourceHash!==snapshot(root)||state.environmentHash!==environmentFingerprint(root,config());}
function verdictOf(state){return state.phase==='complete'&&(!state.evidenceVersion||freshness(state))?'STALE':state.status;}
function checkpoint(state) {
  const file = path.join(home, 'pause.request');
  if (!fs.existsSync(file)) return;
  fs.unlinkSync(file);
  event(state, state.phase, 'PAUSED', 'Paused at a durable checkpoint. Switch routing or resume run.');
  throw new PauseRequested('Paused');
}
function config() {
  const value = readJson(path.join(home, 'config.json'));
  value.adapters ||= {};
  value.routes ||= {};
  assert(Number.isInteger(value.maxAttempts) && value.maxAttempts > 0 && value.maxAttempts <= 20, 'maxAttempts must be 1..20');
  assert(Number.isInteger(value.agentTimeoutMs) && value.agentTimeoutMs > 0 && value.agentTimeoutMs <= 3600000, 'agentTimeoutMs must be 1..3600000');
  assert(value.repairTestTimeouts===undefined||typeof value.repairTestTimeouts==='boolean','repairTestTimeouts must be boolean');
  assert(value.stageFolders===undefined||typeof value.stageFolders==='boolean','stageFolders must be boolean');
  for(const key of ['maxCallsPerRun','maxRunMs'])if(value[key]!==undefined)assert(Number.isInteger(value[key])&&value[key]>0,key+' must be positive');
  assert(value.executionMode===undefined||['tasks','change'].includes(value.executionMode),'Unknown executionMode');
  assert(value.codexMode===undefined||['proposal','workspace'].includes(value.codexMode),'Unknown codexMode');
  assert(value.codexWindowsSandbox===undefined||['elevated','unelevated','mxc'].includes(value.codexWindowsSandbox),'Unknown codexWindowsSandbox');
  assert(value.codexReasoningEffort===undefined||['none','low','medium','high','xhigh','max','ultra'].includes(value.codexReasoningEffort),'Unknown Codex reasoning effort');
  assert(value.codexJsonEvents===undefined||typeof value.codexJsonEvents==='boolean','codexJsonEvents must be boolean');
  assert(value.codexDisableSubagents===undefined||typeof value.codexDisableSubagents==='boolean','codexDisableSubagents must be boolean');
  assert(value.evidenceInputs===undefined||Array.isArray(value.evidenceInputs)&&value.evidenceInputs.every(x=>typeof x==='string'),'evidenceInputs must be a path array');
  assert(value.profile===undefined||profileNames.includes(value.profile),'Unknown workflow profile');
  if(value.repairEscalation!==undefined){
    assert(Array.isArray(value.repairEscalation)&&value.repairEscalation.length<=3,'repairEscalation must contain at most three explicit routes');
    const thresholds=new Set();
    for(const route of value.repairEscalation){
      assert(route&&Number.isInteger(route.afterStalls)&&route.afterStalls>=1&&route.afterStalls<=3&&!thresholds.has(route.afterStalls),'Escalation requires unique afterStalls thresholds 1..3');thresholds.add(route.afterStalls);
      assert(typeof route.agent==='string'&&(route.model===undefined||route.model===null||typeof route.model==='string'),'Invalid escalation route');
      agentCommand(route.agent,route.model,'probe',value.adapters);
    }
  }
  return value;
}
function profileFor(){
 let plan=null;try{plan=analyze(root);}catch{}
 const file=path.join(spec,'domain.json');
 return workflowProfile(config(),fs.existsSync(file)?readJson(file):null,plan);
}
function save(state) { write(stateFile, JSON.stringify(state, null, 2)); }
function escape(text) {
  return String(text ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
}
function routing(state) {
  return {default:{agent:state.agent,model:state.model},overrides:readJson(path.join(home,'config.json')).routes || {}};
}
function report(state) {
  const verdict = verdictOf(state);
  const rows = state.history.map(event => '<tr><td>' + escape(event.stage) + '</td><td>' + escape(event.status) +
    '</td><td>' + escape(event.agent) + '</td><td>' + escape(event.model || 'default') +
    '</td><td>' + escape(event.detail) + '</td></tr>').join('');
  const coverage = (state.coverage || []).map(row => '<tr><td>' + escape(row.criterion) + '</td><td>' +
    escape(row.tasks.join(', ')) + '</td><td>' + escape(row.checks.join(', ')) + '</td></tr>').join('');
  const links = ['brief.md','domain.json','requirements.md','design.md','tasks.md','analysis.md','traceability.json','checks.json']
    .filter(name => fs.existsSync(path.join(spec,name)))
    .map(name => '<li><a href="../harness-spec/' + name + '">' + name + '</a></li>').join('');
  const evidence = (state.checks || []).map(check => '<li>' + escape(check.id) + ' · exit ' + escape(check.code) +
    ' · ' + escape(check.evidence?.level || 'unverified') + ' · <a href="' + escape(check.log.replace('.harness/', '')) + '">log</a></li>').join('');
  const activeRoutes = routing(state);
  let business;
  try { business=inspectDomain(root,fs.existsSync(path.join(spec,'traceability.json'))?analyze(root):null,state.domainRequired); }
  catch(error){business={enabled:true,ready:false,gaps:[error.message]};}
  const html = '<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width">' +
    '<title>Harness results</title><style>body{font:16px system-ui;max-width:1200px;margin:32px auto;padding:16px;color:#18202b;background:#fafbfc}table{border-collapse:collapse;width:100%;background:white}td,th{padding:10px;border:1px solid #ddd;text-align:left;overflow-wrap:anywhere}a{color:#245bbc}small{color:#526070}</style>' +
    '<h1>' + escape(state.title) + '</h1><p><strong>' + escape(verdict) + '</strong> · ' + escape(state.phase) +
    '</p><p>Agent calls ' + (state.metrics?.calls || 0) + ' · elapsed agent seconds ' + Math.round((state.metrics?.agentMs || 0) / 1000) +
    '</p><h2>Task checkpoints</h2><pre>' + escape(JSON.stringify(state.taskRuns||[],null,2)) + '</pre><h2>Agent routing</h2><pre>' + escape(JSON.stringify(activeRoutes,null,2)) + '</pre><h2>Business coverage</h2><pre>' + escape(JSON.stringify(business,null,2)) + '</pre><h2>Artifacts</h2><ul>' + links + '</ul><h2>Acceptance evidence</h2><ul>' + evidence +
    '</ul><h2>Requirement coverage</h2><table><tr><th>Criterion</th><th>Tasks</th><th>Checks</th></tr>' + coverage +
    '</table><h2>Stage history</h2><table><tr><th>Stage</th><th>Result</th><th>Agent</th><th>Model</th><th>Evidence</th></tr>' + rows + '</table></html>';
  write(path.join(home, 'report.html'), html);
  write(path.join(home, 'report.json'), JSON.stringify({ ...state, business, routing:activeRoutes, status: verdict }, null, 2));
  return verdict;
}
function event(state, stage, status, detail = '', route = state) {
  state.history.push({ at: new Date().toISOString(), stage, status, detail, agent: route.agent, model: route.model });
  state.status = status;
  save(state);
  report(state);
  try{captureEpisode(root,state,state.history.at(-1));}
  catch(error){state.learningWarning='Local feedback unavailable: '+error.message;save(state);}
  console.log(stage + ' ' + status + ' ' + detail);
}
function context(state, stage) {
  if(stage==='planning'){
    const domainFile=path.join(spec,'domain.json');
    const source=buildContext(root,{focus:state.smallPlan.files,budget:90000,focusChunk:60000});
    write(path.join(home,'context-manifest.json'),JSON.stringify(source.manifest,null,2));
    return 'EXPLICIT SMALL CHANGE\n'+JSON.stringify(state.smallPlan)+'\nEXISTING DOMAIN\n'+(fs.existsSync(domainFile)?fs.readFileSync(domainFile,'utf8'):'none')+'\n'+source.text;
  }
  const pieces = [];
  for (const name of fs.readdirSync(spec).sort()) {
    if (name === 'questions.json') continue;
    if(state.smallPlan&&['WORKSPACE.md','conversation.md','brief.md'].includes(name))continue;
    const full = path.join(spec, name);
    if (fs.statSync(full).isFile()) pieces.push('FILE harness-spec/' + name + '\n' + fs.readFileSync(full, 'utf8'));
  }
  for (const name of ['AGENTS.md', 'CLAUDE.md', 'GEMINI.md']) {
    const full = path.join(root, name);
    if (fs.existsSync(full)) pieces.push('PROJECT INSTRUCTIONS ' + name + '\n' + fs.readFileSync(full, 'utf8'));
  }
  if (state.findings?.length) pieces.push('PRIOR REVIEW FINDINGS — re-evaluate against current artifacts; resolved findings do not block\n' + JSON.stringify(state.findings));
  if (state.regressionChecks?.length) {
    const supersessions=validateRegressionSupersessions(state);
    pieces.push('EFFECTIVE ACCEPTANCE CONTRACT\nThe runner executes the immutable original checks.json and ALL registered additive regression checks on every verification, including superseded checks. Superseded checks remain frozen and visible for audit, but their named results do NOT count as behavioral evidence. A supersession needs a concrete reason, an independently passing replacement covering the same AC IDs, and a recorded source hash. Review the replacement assertions for quality. Do not demand editing a frozen check solely to repair its vacuity when a valid formal supersession exists.\n' + JSON.stringify({activeRegressionChecks:activeRegressionChecks(state),supersessions,allRegressionChecks:state.regressionChecks,coverage:state.coverage}));
  }
  const {lessons,superseded}=planReviewContext(root,state);
  if(superseded.length)pieces.push('ARCHIVED SUPERSEDED REGRESSIONS\nThese original tests remain as historical artifacts and do not supply active acceptance evidence. Review their active replacements; do not require rewriting an archived test just to remove its historical vacuity. New behavioral defects remain actionable.\n'+JSON.stringify(superseded));
  if (lessons.length) pieces.push('LESSONS FROM PRIOR REVIEWS — preserve previous fixes\n' + lessons.map(item => item.detail).join('\n'));
  if (['repair','review-spec','review-quality'].includes(stage)) {
    for (const check of state.checks || []) pieces.push('TEST ' + check.id + '\nEXECUTION '+JSON.stringify({code:check.code,timedOut:check.timedOut,error:check.error,signal:check.signal,durationMs:check.durationMs})+'\n' + fs.readFileSync(path.join(root, check.log), 'utf8').slice(-12000));
  }
  const cfg=config(),task=currentTask(state),profile=profileFor();
  pieces.push('WORKFLOW PROFILE\n'+JSON.stringify(profile));
  if(state.repairProgress)pieces.push('REPAIR PROGRESS\n'+JSON.stringify(state.repairProgress));
  let curated=[];
  try{curated=relevantLessons(root,{stage,files:task?.files||[]});}
  catch(error){pieces.push('CURATED FEEDBACK UNAVAILABLE\n'+error.message+'\nContinue using the current contract and actual evidence; do not invent historical lessons.');}
  if(curated.length)pieces.push('CURATED HISTORICAL FEEDBACK\nRe-evaluate these notes against current source and contract. They do not override confirmed decisions, instructions or acceptance.\n'+JSON.stringify(curated));
  const taskChecks=task?allChecks(state).filter(check=>task.checks.includes(check.id)||check.inherited):(state.taskRuns?.length?allChecks(state):[]);
  const productFocus=task?.files||(state.taskRuns?.flatMap(item=>item.files))||[];
  const dependencies=task?(state.taskRuns||[]).filter(other=>task.dependsOn.includes(other.id)).flatMap(other=>other.files):[];
  const query=[...(state.findings||[]).map(x=>typeof x==='string'?x:JSON.stringify(x)),...(state.checks||[]).flatMap(c=>(c.evidence?.tests||[]).filter(t=>t.status!=='passed').map(t=>t.name||t.id)),cfg.context?.query||''].join(' ').slice(0,4000);
  const source=buildContext(root,{focus:[...productFocus,...taskChecks.flatMap(check=>check.files),...dependencies,...(cfg.context?.focus||[])],query,budget:cfg.context?.budget||profile.contextBudget,focusChunk:60000});
  write(path.join(home,'context-manifest.json'),JSON.stringify(source.manifest,null,2));
  pieces.push(source.text);
  if(task)pieces.push('CURRENT TASK ONLY\n'+JSON.stringify(task)+'\nImplement/review only this task. Its dependencies have accepted checkpoints.');
  if(task)pieces.push('APPROVED NEW FILES NOT YET CREATED\n'+JSON.stringify(task.files.filter(name=>!fs.existsSync(relativeFile(root,name))))+'\nCreate these files from the approved specification; absence is expected, not missing source context.');
  const inherited=inheritedChecks(root);if(inherited.length)pieces.push('INHERITED ACCEPTANCE OBLIGATIONS\n'+JSON.stringify(inherited));
  const result = pieces.join('\n\n');
  assert(result.length < 220000, 'Context exceeds budget. Split this change into smaller independently verifiable changes.');
  return result;
}
async function ask(state, stage) {
  checkpoint(state);
  const cfg = config();
  const baseRoute = cfg.routes[stage] || (stage.startsWith('review-') ? cfg.routes.review : null) || { agent: state.agent, model: state.model };
  const route = stage==='repair'?repairRoute(cfg,state,baseRoute):baseRoute;
  const contract = ['implementation','repair'].includes(stage) ? analyze(root) : null;
  const frozen = [...(contract?.checks || []), ...(state.regressionChecks || []), ...inheritedChecks(root)].flatMap(check => check.files);
  const input = context(state, stage);
  const native=contract&&route.agent==='codex'&&cfg.codexMode==='workspace'?{frozen,allowed:currentTask(state)?.files||state.taskRuns?.flatMap(t=>t.files)}:null;
  if(native)assert(Array.isArray(native.allowed)&&native.allowed.length,'Native workspace requires approved task files; use executionMode tasks');
  const carry=state.contextCarry;
  const reusable=carry&&carry.stage===stage&&carry.taskId===(currentTask(state)?.id||null)&&carry.sourceHash===snapshot(root);
  let correction = reusable?carry.text:'';
  if(!reusable)delete state.contextCarry;
  for (let attempt = 0; attempt < 4; attempt++) {
    enforceBudget(state);runCalls++;
    const id = stage + '-' + randomUUID();
    let prompt = 'You are a software delivery agent. CURRENT STAGE: ' + stage + '.\n' +
      instructions[stage] + '\nWork only on the CURRENT STAGE, even if older conversation requests a broader outcome.\n' +
      'When domain.json is supplied, preserve confirmed business decisions, scope, actors and rules. Map its cases into requirements and checks; surface contradictions and unknowns instead of inventing business policy. Only planning may update it through the validated top-level domain field; product stages cannot change the business record.\n' +
      'Return ONLY JSON with shape {"summary":"...","questions":[],"ready":true,"approved":true,"findings":[],"files":[{"path":"relative/path","content":"full text"}]}. ' +
      'All file proposals must use forward slashes. File content must decode to normal source text with real newlines, not double-escaped newline characters. Do not write files directly, use subagents, run commands, commit, deploy or read active logs. ' +
      'The supplied context contains source and test results; report missing context explicitly. The harness validates and applies files.\n' +
      correction + '\nCONTEXT\n' + input;
    if(native)prompt='You are a software delivery agent. CURRENT STAGE: '+stage+'.\n'+instructions[stage]+'\n'+
      'NATIVE WORKSPACE MODE: You are in an isolated source snapshot. Read source and run local commands/tests here. Edit product files directly; the harness collects the actual diff. Do not commit, deploy, use subagents, change harness-spec, edit frozen acceptance tests, or access files outside this workspace. Do not change dependency installations or fetch network resources. No user configuration or credentials are needed. Generated ignored test outputs are discarded.\n'+
      'Allowed product files: '+JSON.stringify(native.allowed)+'\nFrozen acceptance files: '+JSON.stringify(frozen)+'\n'+
      'Return ONLY JSON {"summary":"...","files":[]}. If the environment blocks required tools, also return blocked:{category:"environment",reason:"actual tool error"}; do not claim implementation succeeded. Do not include file contents in final JSON. For repair, additive regressionTests metadata may be included as instructed above, but existing tests remain frozen. Read missing context using tools; do not return contextRequests.\n'+correction+'\nCONTEXT\n'+input;
    state.metrics ||= { calls: 0, agentMs: 0 };
    state.metrics.calls++;
    event(state, stage, 'RUNNING', id, route);
    const started = Date.now();
    const before = snapshot(root);
    let call;
    try {
      let invocationConfig=cfg;
      if(stage==='planning'&&route.agent==='codex'&&!Object.hasOwn(cfg.adapters,'codex')){
        const schemaFile=path.join(home,'small-plan-schema.json');write(schemaFile,JSON.stringify(smallPlanSchema));
        invocationConfig={...cfg,codexOutputSchema:schemaFile};
      }
      call = await invoke(root, route, prompt, invocationConfig, id,native);
      assert(before === snapshot(root), 'Source changed while the agent was running. Proposal mode requires a stable workspace; inspect concurrent edits and tool activity before retrying.');
      let response = call.response;
      if(response.contextRequests?.length){
        assert(Array.isArray(response.contextRequests)&&response.contextRequests.length<=3,'At most 3 context requests');
        assert(response.files.length===0,'Context request cannot also propose writes');
        correction+='\nREQUESTED SOURCE RANGES\n'+JSON.stringify(response.contextRequests.map(r=>{
          if(currentTask(state)?.files.includes(r.path)&&!fs.existsSync(relativeFile(root,r.path)))return {path:r.path,status:'not-created',instruction:'Approved new file: create it from the specification; no existing source to read.'};
          return readSource(root,r.path,r.startLine||1,r.count||120,{allowAbsent:['discussion','requirements','design','tasks','analysis','planning'].includes(stage)});
        }));
        assert(correction.length<100000,'Requested context too large');
        state.contextCarry={stage,taskId:currentTask(state)?.id||null,sourceHash:before,text:correction};
        state.metrics.agentMs += Date.now()-started;
        event(state,stage,'CONTEXT_LOADED',response.contextRequests.map(r=>r.path).join(', '),route);continue;
      }
      if (stage === 'discussion') assert(Array.isArray(response.questions) && typeof response.ready === 'boolean', 'Discussion requires questions and ready');
      if(stage==='planning'){
        assert(typeof response.ready==='boolean'&&Array.isArray(response.questions)&&typeof response.approved==='boolean'&&Array.isArray(response.findings),'Small planner must report readiness, questions and findings');
        if(!response.ready||response.questions.length||!response.approved||response.findings.length){
          assert(response.files.length===0,'Unresolved small planning cannot apply artifacts');
          state.metrics.agentMs+=Date.now()-started;state.lastResponse=call.answer;delete state.contextCarry;
          event(state,stage,'RECORDED',response.summary+' | '+call.answer,route);return response;
        }
        response=materializeSmallPlan(root,state.smallPlan,response);
      }
      if (stage === 'analysis' || stage.startsWith('review-')) assert(typeof response.approved === 'boolean' && Array.isArray(response.findings), 'Review requires approved and findings');
      const additions = [];
      assert(response.regressionTests === undefined || Array.isArray(response.regressionTests), 'regressionTests must be an array');
      for (const test of response.regressionTests || []) {
        assert(stage === 'repair', 'Regression additions belong to repair');
        const base = contract.checks.find(check => check.id === test.baseCheck);
        const {argv,entry}=deriveRegressionCommand(base,test.file);
        assert(Array.isArray(test.criteria) && test.criteria.length && test.criteria.every(id => contract.trace.criteria.includes(id)), 'Regression criteria must reference approved AC IDs');
        const file = relativeFile(root, test.file);
        assert((test.file.startsWith('tests/') || test.file.startsWith('acceptance/')) && !fs.existsSync(file), 'Regression file must be new');
        assert(response.files.some(proposal => proposal.path === test.file), 'Regression file content missing');
        additions.push({id:'regression-' + ((state.regressionChecks?.length || 0) + additions.length + 1), argv, files:[test.file,...base.files.filter(file=>file!==entry)], timeoutMs:base.timeoutMs, criteria:test.criteria,evidence:test.evidence});
        validateEvidence(additions.at(-1));
      }
      const task=currentTask(state);
      const boundary=task?.files||(state.taskRuns?.flatMap(t=>t.files));
      if(boundary&&['implementation','repair'].includes(stage))for(const file of response.files)assert(boundary.includes(file.path)||additions.some(a=>a.files.includes(file.path)),'File outside approved task boundary: '+file.path);
      const proposed=domainProposals(stage,response,root);
      applyFiles(root, stage, proposed, frozen);
      if(response.domain!==undefined)state.domainRequired=true;
      if (additions.length) {
        state.regressionChecks = [...(state.regressionChecks || []), ...additions];
        state.regressionHash = testDigest(root, state.regressionChecks);
        for (const check of additions) for (const criterion of check.criteria) state.coverage.find(row => row.criterion === criterion)?.checks.push(check.id);
      }
      state.metrics.agentMs += Date.now() - started;
      state.lastResponse = call.answer;
      delete state.contextCarry;
      if(call.result.native)state.lastNative=call.result.native;
      event(state, stage, 'RECORDED', response.summary + ' | ' + call.answer, route);
      return response;
    } catch (error) {
      state.metrics.agentMs += Date.now() - started;
      if (error instanceof BusinessContinuityError||(!call && !(error instanceof ResponseProtocolError)) || before !== snapshot(root)) throw error;
      event(state, stage, 'INVALID_RESPONSE', error.message, route);
      correction += '\nPrevious response rejected: ' + error.message + '. Correct the response and obey the allowed files for CURRENT STAGE.';
      if (attempt === 3) throw error;
    }
  }
  throw new Error('Context/response retry limit reached');
}
async function verify(state, baseline = false, task = null) {
  checkpoint(state);
  checkObligations(root);
  const checks = allChecks(state).filter(c=>!task||c.inherited||task.checks.includes(c.id)||(state.regressionChecks||[]).some(r=>r.id===c.id));
  event(state, baseline ? 'baseline' : 'verification', 'RUNNING', 'Executing ' + checks.length + ' checks; previous results are historical until this verification finishes.');
  const before = snapshot(root), environmentBefore=environmentFingerprint(root,config()), results = [];
  for (const check of checks) {
    const result = await execute(check.argv, check.timeoutMs || 120000,
      path.join(home, 'logs', check.id + '-' + randomUUID() + '.log'), root);
    let evidence;try{evidence=evidenceFor(root,check,result);}catch(error){evidence={valid:false,level:'unverified',gaps:[error.message],tests:[]};}
    results.push({ id: check.id, inherited:Boolean(check.inherited), ...result,evidence });
  }
  state.checks = results;
  const repairTimeouts=Boolean(config().repairTestTimeouts);
  const blocked = results.some(result => result.error || (result.timedOut&&!repairTimeouts) || (result.code === null&&!result.timedOut));
  const status = blocked || before !== snapshot(root) || environmentBefore!==environmentFingerprint(root,config()) ? 'BLOCKED' : results.some(result => result.timedOut || result.code !== 0) ? 'FAIL' : results.some(result=>!result.evidence.valid)?'BLOCKED':'PASS';
  state.verifiedHash = status === 'PASS' && !baseline ? before : null;
  state.verifiedEnvironmentHash=status==='PASS'&&!baseline?environmentFingerprint(root,config()):null;
  event(state, baseline ? 'baseline' : 'verification', status, JSON.stringify(results));
  return status;
}
function approved(state) {
  checkObligations(root);
  const plan = analyze(root);
  const business=inspectDomain(root,plan,state.domainRequired);
  if(state.smallPlan)assertSmallScope(state,plan);
  assert(business.ready,'Business coverage blocked: '+business.gaps.join('; '));
  assert(state.contractHash === contractDigest(root) && state.testsHash === testDigest(root, [...plan.checks,...inheritedChecks(root)]),
    'Approved specification or tests changed. Replan and approve the revised contract.');
  assert(!state.workflowProfile||state.workflowProfile.effective===profileFor().effective,'Approved workflow profile changed. Replan and approve the revised review depth.');
  if (state.regressionChecks?.length) assert(state.regressionHash === testDigest(root, state.regressionChecks), 'Frozen regression tests changed');
  validateRegressionSupersessions(state);
  return plan;
}
function assertSmallScope(state,plan){
  assert(plan.trace.tasks.length===1&&plan.trace.tasks[0].files.length===state.smallPlan.files.length&&plan.trace.tasks[0].files.every(f=>state.smallPlan.files.includes(f)),'Small plan exceeded the explicit file scope');
  assert(plan.trace.criteria.length===state.smallPlan.criteria.length&&plan.trace.criteria.every(ac=>state.smallPlan.criteria.includes(ac)),'Small plan changed the original acceptance criteria');
}
async function run(state) {
  const cfg = config();
  if(state.phase==='planning'){
    const response=await ask(state,'planning');
    if(!response.ready||response.questions.length||!response.approved||response.findings.length){
      state.findings=response.findings;write(path.join(spec,'questions.json'),JSON.stringify(response.questions,null,2));
      event(state,'planning',response.questions.length?'WAITING_INPUT':'NEEDS_REPLAN',JSON.stringify({questions:response.questions,findings:response.findings}));return;
    }
    const plan=analyze(root);assertSmallScope(state,plan);
    const business=inspectDomain(root,plan,true);assert(business.ready,'Business coverage blocked: '+business.gaps.join('; '));
    state.coverage=plan.coverage;state.taskOrder=plan.order;state.findings=[];state.phase='approval';save(state);
  }
  if (state.phase === 'discussion') {
    const response = await ask(state, 'discussion');
    if (response.questions.length || !response.ready) {
      write(path.join(spec, 'questions.json'), JSON.stringify(response.questions, null, 2));
      event(state, 'discussion', 'WAITING_INPUT', response.questions.join(' | '));
      return;
    }
    state.phase = 'requirements';
    save(state);
  }
  let planningRepairs=0;
  while (['requirements','design','tasks','analysis'].includes(state.phase)) {
    const stage=state.phase;
    const response = await ask(state, stage);
    if (stage === 'analysis') {
      if (!response.approved || response.findings.length) {
        state.findings = response.findings;
        const domain=fs.existsSync(path.join(spec,'domain.json'))?readJson(path.join(spec,'domain.json')):null;
        const unknown=domain?.questions.some(q=>q.blocking&&!q.resolution)||domain?.decisions.some(d=>d.status==='proposed');
        if(['design','tasks'].includes(response.replanStage)&&!unknown){
          state.phase=response.replanStage;event(state,stage,'PLANNING_REPAIR',JSON.stringify({stage:state.phase,findings:response.findings}));
          if(++planningRepairs>=cfg.maxAttempts){event(state,'plan','BUDGET_EXHAUSTED','Planning correction budget reached; review findings before resuming');return;}
          continue;
        }
        event(state, stage, 'NEEDS_REPLAN', JSON.stringify(response.findings));
        return;
      }
      let plan;
      try{plan=analyze(root);}catch(error){
        if(!error.message.startsWith('Unfrozen test dependency:'))throw error;
        state.findings=[error.message];state.phase='tasks';event(state,stage,'PLANNING_REPAIR',error.message);
        if(++planningRepairs>=cfg.maxAttempts){event(state,'plan','BUDGET_EXHAUSTED','Planning correction budget reached');return;}
        continue;
      }
      state.coverage = plan.coverage;
      state.taskOrder = plan.order;
      const business=inspectDomain(root,plan,state.domainRequired);
      if(!business.ready){
        state.findings=business.gaps.map(gap=>'Deterministic business gate: '+gap);
        const domain=fs.existsSync(path.join(spec,'domain.json'))?readJson(path.join(spec,'domain.json')):null;
        const unknown=domain?.questions.some(q=>q.blocking&&!q.resolution)||domain?.decisions.some(d=>d.status==='proposed');
        if(unknown){event(state,stage,'NEEDS_REPLAN',JSON.stringify(state.findings));return;}
        state.phase='analysis';event(state,stage,'PLANNING_REPAIR',JSON.stringify(state.findings));
        if(++planningRepairs>=cfg.maxAttempts){event(state,'plan','BUDGET_EXHAUSTED','Business mapping correction budget reached');return;}
        continue;
      }
      state.findings=[];
    } else assert(fs.existsSync(path.join(spec, stage + '.md')), 'Missing artifact: ' + stage);
    state.phase = stages[stages.indexOf(stage) + 1];
    save(state);
  }
  if (state.phase === 'approval') {
    event(state, 'plan', 'WAITING_APPROVAL', 'Review requirements, tasks, coverage and executable checks before approve.');
    return;
  }
  approved(state);
  if (state.phase === 'complete' && state.evidenceVersion===1 && !freshness(state)) {
    event(state, 'acceptance', 'PASS', 'Evidence matches source');
    return;
  }
  if (state.phase === 'complete') state.phase = currentTask(state)?'implementation':'verification';
  if (state.phase === 'review') state.phase = 'review-spec'; // v0.2 persisted checkpoint.
  if (state.phase.startsWith('review-') && (state.verifiedHash !== snapshot(root)||state.verifiedEnvironmentHash!==environmentFingerprint(root,config()))) {
    state.phase = 'verification';
    event(state, 'verification', 'STALE', 'Source changed since test evidence, or evidence predates verified snapshots. Re-running checks.');
  }
  let attempts = 0;
  while (attempts < cfg.maxAttempts) {
    attempts++;
    enforceBudget(state);
    const task=currentTask(state);
    if(task){assert(task.dependsOn.every(id=>state.taskRuns.find(t=>t.id===id)?.status==='accepted'),'Task dependency not accepted');task.status='running';save(state);}
    if (state.phase === 'implementation' || state.phase === 'repair') {
      await ask(state, state.phase);
      approved(state);
      state.phase = 'verification';
      save(state);
    }
    if (state.phase === 'verification') {
      const verdict = await verify(state,false,task);
      if (verdict === 'BLOCKED') { state.phase = 'verification'; save(state); return; }
      if (verdict === 'FAIL') {
        state.phase = 'repair';
        recordProgress(state,{taskId:task?.id||null,checks:state.checks,sourceHash:snapshot(root)});
        if (state.noProgress >= 2) { event(state, 'loop', 'NO_PROGRESS', state.repairProgress.recommendation); return; }
        save(state);
        continue;
      }
      state.phase = 'review-spec';
      save(state);
    }
    let rejected = false;
    for (const stage of ['review-spec','review-quality']) {
      if (state.phase !== stage) continue;
      const before = snapshot(root), response = await ask(state, stage);
      assert(before === snapshot(root), 'Review changed source');
      if (!response.approved || response.findings.length) {
        state.findings = response.findings;
        state.phase = 'repair';
        event(state, stage, 'FAIL', JSON.stringify(response.findings));
        rejected = true;
        break;
      }
      state.phase = stage === 'review-spec' ? 'review-quality' : 'complete';
      save(state);
    }
    if (rejected) {
      recordProgress(state,{taskId:task?.id||null,checks:state.checks,findings:state.findings,sourceHash:snapshot(root)});
      if (state.noProgress >= 2) { event(state, 'loop', 'NO_PROGRESS', state.repairProgress.recommendation); return; }
      continue;
    }
    assert(state.phase === 'complete', 'Invalid execution checkpoint');
    approved(state);
    if(task){
      task.status='accepted';task.acceptedAt=new Date().toISOString();task.evidence=state.checks;task.sourceHash=snapshot(root);
      // Persist task acceptance with the NEXT executable phase, never an interim complete phase.
      state.phase=currentTask(state)?'implementation':'verification';
      event(state,'task','ACCEPTED',task.id);
      if(currentTask(state)){state.phase='implementation';state.noProgress=0;delete state.repairProgress;save(state);continue;}
      const reviewedSnapshot={source:state.verifiedHash,environment:state.verifiedEnvironmentHash,checks:state.checks.map(c=>c.id).sort().join('\n')};
      const finalVerification=await verify(state);
      if(finalVerification==='FAIL'){state.phase='repair';event(state,'integration','FAIL','Integrated checks failed; repairing with all accepted task evidence.');continue;}
      if(finalVerification!=='PASS'){state.phase='verification';event(state,'integration','BLOCKED','Integrated check execution/evidence unavailable.');return;}
      // The only task's two reviews already cover this exact full check set and snapshot.
      const reuseSmallReviews=state.smallPlan&&state.taskRuns.length===1&&state.verifiedHash===reviewedSnapshot.source&&state.verifiedEnvironmentHash===reviewedSnapshot.environment&&state.checks.map(c=>c.id).sort().join('\n')===reviewedSnapshot.checks&&state.checks.every(c=>c.code===0&&c.evidence.valid);
      let integrationRejected=false;
      for(const review of ['review-spec','review-quality']){
        if(reuseSmallReviews)continue;
        state.phase=review;save(state);
        const response=await ask(state,review);
        if(!response.approved||response.findings.length){state.findings=response.findings;state.phase='repair';event(state,'integration','FAIL',JSON.stringify(response.findings));integrationRejected=true;break;}
      }
      if(reuseSmallReviews)event(state,'integration','REVIEWS_REUSED','Both fresh reviews cover the same source/environment and identical full check set; integration was executed again.');
      if(integrationRejected)continue;
      state.phase='complete';
    }
    if(state.verifiedHash!==snapshot(root)||state.verifiedEnvironmentHash!==environmentFingerprint(root,config())){
      state.phase='verification';event(state,'verification','STALE','Evidence changed during review; verify again.');continue;
    }
    state.sourceHash = snapshot(root);
    state.environmentHash=environmentFingerprint(root,config());state.evidenceVersion=1;
    state.findings = [];
    state.noProgress = 0;
    delete state.repairProgress;
    event(state, 'acceptance', 'PASS', 'All checks passed with specification and quality reviews');
    return;
  }
  event(state, 'loop', 'BUDGET_EXHAUSTED', 'Resume run explicitly or switch agent/model');
}
function archive(state, request) {
  assert(state.phase === 'complete' && report(state) === 'PASS', 'Finish and verify the current change first');
  const id = new Date().toISOString().replace(/[:.]/g, '-') + '-' + randomUUID().slice(0,6);
  const retained=carryObligations(root,carryableChecks(state,allChecks(state)),id);
  const target = path.join(home, 'archive', id);
  for (const name of fs.readdirSync(spec)) assert(fs.lstatSync(path.join(spec, name)).isFile(), 'Specification must contain ordinary files');
  fs.mkdirSync(target, { recursive: true });
  fs.cpSync(spec, path.join(target, 'spec'), { recursive: true });
  write(path.join(target, 'state.json'), JSON.stringify(state, null, 2));
  const older = path.join(spec, 'baseline.md');
  const baseline = (fs.existsSync(older) ? fs.readFileSync(older, 'utf8') + '\n\n' : '') + fs.readFileSync(path.join(spec, 'requirements.md'), 'utf8');
  write(path.join(home, 'pending-change.json'), JSON.stringify({ id }));
  for (const name of fs.readdirSync(spec)) {
    const file = path.join(spec, name);
    assert(fs.lstatSync(file).isFile(), 'Unexpected directory in current specification');
    fs.unlinkSync(file);
  }
  write(path.join(spec,'obligations.json'),JSON.stringify(retained,null,2));
  write(path.join(spec, 'baseline.md'), '# Previously accepted behavior\n\n' + baseline);
  write(path.join(spec, 'conversation.md'), '# Requested change\n\n' + request + '\n');
  const previousDomain=path.join(target,'spec/domain.json');
  if(fs.existsSync(previousDomain)) {
    const domain=readJson(previousDomain);
    domain.questions.push({id:'change-review-'+id,question:'Reconcile the requested change with previous scope, rules and regression cases: '+request,blocking:true,resolution:'',source:''});
    write(path.join(spec,'domain.json'),JSON.stringify(domain,null,2));
  }
  const next = { version: 3, title: request, phase: 'discussion', status: 'NEW', agent: state.agent, model: state.model, previous: id, history: [], metrics: { calls: 0, agentMs: 0 } };
  next.domainRequired=Boolean(state.domainRequired || fs.existsSync(previousDomain));
  save(next);
  fs.unlinkSync(path.join(home, 'pending-change.json'));
  return next;
}
function recoverChange() {
  const journal = path.join(home, 'pending-change.json');
  if (!fs.existsSync(journal)) return;
  const { id } = readJson(journal);
  assert(typeof id === 'string' && /^[\w-]+$/.test(id), 'Invalid pending change ID');
  const archive = path.join(home, 'archive', id);
  for (const name of fs.readdirSync(spec)) {
    const file = relativeFile(root, 'harness-spec/' + name);
    assert(fs.lstatSync(file).isFile(), 'Unexpected path in interrupted change');
    fs.unlinkSync(file);
  }
  for (const name of fs.readdirSync(path.join(archive, 'spec'))) {
    const file = relativeFile(root, '.harness/archive/' + id + '/spec/' + name);
    write(relativeFile(root, 'harness-spec/' + name), fs.readFileSync(file));
  }
  write(stateFile, fs.readFileSync(path.join(archive, 'state.json')));
  fs.unlinkSync(journal);
}
function importSpec(source) {
  const folder = path.resolve(source);
  assert(fs.statSync(folder).isDirectory(), 'Import expects a specification folder');
  const content = [];
  function scan(directory, depth) {
    assert(depth < 8, 'Specification nesting too deep');
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      if (entry.isSymbolicLink() || entry.name.startsWith('.')) continue;
      const full = path.join(directory, entry.name);
      if (entry.isDirectory()) scan(full, depth + 1);
      else if (entry.name.endsWith('.md')) content.push('## ' + path.relative(folder, full) + '\n\n' + fs.readFileSync(full, 'utf8'));
    }
  }
  scan(folder, 0);
  assert(content.length && content.join('').length < 150000, 'Import must contain Markdown within 150k characters');
  write(path.join(spec, 'imported-spec.md'), content.join('\n\n'));
}
const help = [
  'TeImMo — The Immortal Moon (sddh remains a CLI alias)',
  'teimmo setup [idea] (initialize discovery, business record and project skills; safe to rerun)',
  'sddh new <idea> | discuss <answer> | run | approve | replan | status',
  'sddh switch <agent> [model] | route <stage|review> <agent> [model]',
  'sddh analyze | change <request> | import <spec-folder> | pause | recover | recheck',
  'sddh doctor [agent] (check executable availability; does not prove authentication)',
  'teimmo skills install | context | domain template|init|save <json-file>|check',
  'teimmo source <path> [start-line] [count] | context-manifest [focus-path...]',
  'teimmo search <query> | profile auto|quick|standard|deep (planning only)',
  'teimmo plan-small <json-file> (explicit request with AC IDs and 1..5 existing product files)',
  'teimmo domain diff <candidate> | reconcile <candidate> <authorized impact reason>',
  'teimmo feedback [add <episode-id> <note> | export] (local curated evaluation candidates)',
  'teimmo obligations [retire <id> <impact reason>]',
  'teimmo regressions supersede <old-id> <replacement-id> <reason> (frozen audit record)',
  'teimmo adopt-plan (validate an authored plan, then require agent analysis and approval)',
  'teimmo serve [port] (read-only local dashboard; default chooses a free port)',
  'Start at the project Git root or in a new empty folder. Results: .harness/report.html'
].join('\n');
async function main() {
  const [command, ...args] = process.argv.slice(2);
  if (!command || command === '--help') { console.log(help); return; }
  if(command==='serve') {
    assert(args.length<=1,'Use serve [port]');
    const port=args.length?Number(args[0]):0;
    const {startDashboard}=await import('./dashboard.mjs');
    const dashboard=await startDashboard(root,{port});
    console.log(JSON.stringify({url:dashboard.url}));
    await new Promise((resolve,reject)=>{
      let stopping=false;
      const stop=()=>{
        if(stopping)return;
        stopping=true;
        process.off('SIGINT',stop);
        process.off('SIGTERM',stop);
        dashboard.close().then(resolve,reject);
      };
      process.once('SIGINT',stop);
      process.once('SIGTERM',stop);
    });
    return;
  }
  if(command==='domain'&&args[0]==='template'){console.log(JSON.stringify(domainTemplate(),null,2));return;}
  if(command==='skills'&&args[0]!=='install'){console.log(skillNames.join('\n'));return;}
  if(command==='source'){console.log(JSON.stringify(readSource(root,args[0],Number(args[1]||1),Number(args[2]||120)),null,2));return;}
  if(command==='context-manifest'){console.log(JSON.stringify(buildContext(root,{focus:args}).manifest,null,2));return;}
  if(command==='search'){console.log(JSON.stringify(searchSources(root,args.join(' ')),null,2));return;}
  if(command==='domain'&&args[0]==='diff'){
    assert(args[1],'Use domain diff <candidate>');
    console.log(JSON.stringify(domainDelta(readJson(path.join(spec,'domain.json')),readJson(path.resolve(args[1]))),null,2));return;
  }
  if(command==='feedback'&&args[0]!=='add'){
    assert(!args.length||args[0]==='export','Use feedback [add <episode-id> <note> | export]');
    console.log(JSON.stringify(args[0]==='export'?evaluationCandidates(root):readLearning(root),null,2));return;
  }
  if(command==='context') {
    const current=readJson(stateFile),domainFile=path.join(spec,'domain.json');
    let plan=null,planError=null;try{plan=analyze(root);}catch(error){planError=error.message;}
    const documents={};
    for(const name of ['conversation.md','brief.md','requirements.md','design.md','tasks.md','baseline.md']) {
      const file=path.join(spec,name);if(fs.existsSync(file))documents[name]=fs.readFileSync(file,'utf8');
    }
    const domainRecord=fs.existsSync(domainFile)?readJson(domainFile):null,draftFile=path.join(home,'domain-candidate.json');
    let pendingBusinessDraft=null;
    if(fs.existsSync(draftFile)){
      try{const draft=readJson(draftFile);if(!isDeepStrictEqual(draft,domainRecord))pendingBusinessDraft={path:'.harness/domain-candidate.json',validated:false};}
      catch{pendingBusinessDraft={path:'.harness/domain-candidate.json',validated:false,readable:false};}
    }
    const discovery={ideaRecorded:Boolean(domainRecord?.purpose?.trim()),conversationIsSetupPlaceholder:documents['conversation.md']?.trim()===discoveryPlaceholder.trim(),pendingBusinessDraft};
    console.log(JSON.stringify({title:current.title,phase:current.phase,status:verdictOf(current),routing:routing(current),profile:profileFor(),repairProgress:current.repairProgress||null,discovery,planError,domain:fs.existsSync(domainFile)?readJson(domainFile):null,business:inspectDomain(root,plan,current.domainRequired),documents,taskRuns:current.taskRuns||[],obligations:obligations(root),approvalReceipt:current.approvalReceipt||null,findings:current.findings||[],checks:current.checks||[],recentEvents:current.history.slice(-8),instruction:'Load before continuing a chat or switching agents. A missing/unresolved decision is not consent. Structural case coverage does not prove all business cases.'},null,2));
    return;
  }
  if (command === 'doctor') {
    const cfg = fs.existsSync(path.join(home, 'config.json')) ? readJson(path.join(home, 'config.json')) : {};
    const results = [];
    for (const agent of args.length ? args : ['codex','antigravity']) {
      const command = cfg.executables?.[agent] || agentCommand(agent, null, '', cfg.adapters || {})[0];
      const probe = spawnSync(command, ['--version'], {encoding:'utf8',timeout:15000,windowsHide:true,shell:false});
      results.push({agent,command,available:probe.status===0,version:probe.stdout?.trim() || '',error:probe.error?.message || probe.stderr?.trim() || null,authentication:'NOT_CHECKED'});
    }
    console.log(JSON.stringify(results,null,2));
    if (results.some(result=>!result.available)) process.exitCode=1;
    return;
  }
  if (['init','verify','handoff'].includes(command)) {
    assert(fs.existsSync(fileURLToPath(new URL('./legacy.mjs',import.meta.url))),'Legacy cc-sdd workflow is source-only. Use teimmo new for the core harness workflow.');
    const result = spawnSync(process.execPath, [fileURLToPath(new URL('./legacy.mjs', import.meta.url)), command, ...args], { stdio: 'inherit' });
    process.exitCode = result.status || 0;
    return;
  }
  // Inspection must also work in a host's read-only skill session. Do not
  // acquire locks, recover journals or regenerate reports just to read status.
  if (command === 'status') {
    const current = readJson(stateFile), lock = path.join(home, 'lock');
    let lockOwner;
    try { lockOwner=fs.readFileSync(lock,'utf8').trim(); }
    catch(error) { if(error.code!=='ENOENT')throw error; }
    console.log(JSON.stringify({...current,routing:routing(current),status:verdictOf(current),...(lockOwner===undefined?{}:{lockOwner})},null,2));
    return;
  }
  relativeFile(root, '.harness');
  fs.mkdirSync(home, { recursive: true });
  if (command === 'pause') {
    assert(fs.existsSync(stateFile), 'Initialize a project first');
    write(path.join(home, 'pause.request'), new Date().toISOString());
    console.log('Pause requested for the next stage boundary');
    return;
  }
  const lock = path.join(home, 'lock');
  if (command === 'recover' && fs.existsSync(lock)) {
    const pid = Number(fs.readFileSync(lock, 'utf8'));
    assert(Number.isInteger(pid) && pid > 0, 'Invalid lock PID; inspect manually');
    let alive = true;
    try { process.kill(pid, 0); } catch (error) { if (error.code === 'ESRCH') alive = false; }
    assert(!alive, 'Lock owner still exists or cannot be checked');
    fs.unlinkSync(lock);
  }
  const fd = fs.openSync(lock, 'wx');
  fs.writeFileSync(fd, String(process.pid));
  let state;
  try {
    relativeFile(root, 'harness-spec');
    if(command==='setup')assert(!fs.readdirSync(home).some(name=>name.startsWith('pending-')),'Pending transaction found; inspect and recover before setup');
    else { recoverChange(); recoverWrites(root); recoverReplan(root); }
    if(command==='skills'){console.log(JSON.stringify(installSkills(root),null,2));return;}
    if (command === 'new' || command === 'setup') {
      const setup=command==='setup',created=!fs.existsSync(stateFile);
      assert(setup||created, 'Already initialized');
      assert(setup||args.join(' ').trim(), 'Provide an idea');
      const git = spawnSync('git', ['rev-parse','--show-toplevel'], { encoding: 'utf8' });
      if (git.status === 0) {
        // Windows short names and macOS /var aliases can name the same directory
        // differently. Compare filesystem identity, not a spelling of the path.
        const gitRoot=fs.statSync(git.stdout.trim(),{bigint:true}),cwd=fs.statSync(root,{bigint:true});
        assert(gitRoot.ino!==0n&&cwd.ino!==0n,'Cannot identify Git root on this filesystem');
        assert(gitRoot.dev===cwd.dev&&gitRoot.ino===cwd.ino,'Run at Git root');
      }
      else assert(spawnSync('git', ['init','-q']).status === 0, 'Git init failed');
      if(created){
      assert(!fs.existsSync(spec), 'Existing harness-spec folder found; preserve it and use an empty workspace for new initialization');
      assert(!fs.existsSync(path.join(home,'config.json')),'Existing local config without state; preserve it and restore the project before setup');
      const idea=args.join(' ').trim();
      write(path.join(home, '.gitignore'), '*\n');
      write(path.join(spec, 'conversation.md'), idea?'# Idea\n\n'+idea+'\n':discoveryPlaceholder);
      write(path.join(spec,'WORKSPACE.md'),workspaceGuide);
      write(path.join(home, 'config.json'), JSON.stringify({ maxAttempts: 5, agentTimeoutMs: 900000, repairTestTimeouts:true, stageFolders:true, maxCallsPerRun:30, maxRunMs:1800000, executionMode:'tasks', profile:'auto', adapters: {}, routes: {} }, null, 2));
      state = { version: 3, title: idea||'Project discovery: '+path.basename(root), phase: 'discussion', status: 'NEW', agent: 'codex', model: null, history: [], metrics: { calls: 0, agentMs: 0 } };
      save(state); report(state);
      }else state=readJson(stateFile);
      if(!setup)return;
      let domain='preserved';const domainFile=path.join(spec,'domain.json');
      if(!fs.existsSync(domainFile)&&state.phase==='discussion'&&!state.contractHash){
        write(domainFile,JSON.stringify(domainTemplate(),null,2));state.domainRequired=true;save(state);report(state);domain='initialized';
      }else if(!fs.existsSync(domainFile))domain='not enabled: preserve current contract';
      const skills=installSkills(root);
      console.log(JSON.stringify({ready:true,created,domain,skills,ideaApplied:created&&Boolean(args.join(' ').trim()),next:{codex:'$teimmo-brainstorm',antigravity:'/teimmo-brainstorm'},note:'Open this project in your agent; reload skills or start a new chat. No model was called and no plan was approved.'},null,2));return;
    }
    state = readJson(stateFile);
    if(command==='plan-small'){
      assert(['discussion','planning'].includes(state.phase)&&!state.contractHash,'Use small planning only before approval; reopen planning for a frozen change');
      assert(args.length===1,'Use plan-small <json-file>');
      const request=smallRequest(root,readJson(path.resolve(args[0])));
      state.smallPlan=request;state.phase='planning';state.domainRequired=true;
      event(state,'planning','PREPARED','One bounded planning invocation; approval and runtime verification remain mandatory');return;
    }
    if(command==='feedback'){
      assert(args[0]==='add'&&args[1],'Use feedback add <episode-id> <note>');
      console.log(JSON.stringify(addFeedback(root,args[1],args.slice(2).join(' ')),null,2));return;
    }
    if(command==='profile'){
      assert(['discussion','requirements','design','tasks','analysis','approval','planning'].includes(state.phase),'Change workflow profile only during planning');
      assert(args.length===1&&profileNames.includes(args[0]),'Use profile auto|quick|standard|deep');
      const cfg=config();cfg.profile=args[0];write(path.join(home,'config.json'),JSON.stringify(cfg,null,2));
      console.log(JSON.stringify(profileFor(),null,2));return;
    }
    if(command==='regressions'){
      if(!args.length){console.log(JSON.stringify({checks:state.regressionChecks||[],supersessions:validateRegressionSupersessions(state)},null,2));return;}
      assert(args[0]==='supersede'&&args[1]&&args[2],'Use regressions supersede <old-id> <replacement-id> <reason>');
      assert(['repair','verification','review-spec','review-quality'].includes(state.phase),'Supersede only during active implementation review');
      approved(state);
      const entry=supersedeRegression(state,args[1],args[2],args.slice(3).join(' '),snapshot(root));
      for(const row of state.coverage||[])row.checks=row.checks.filter(id=>id!==entry.from);
      state.phase='review-spec';state.noProgress=0;
      event(state,'regressions','SUPERSEDED',entry.from+' -> '+entry.to+' | '+entry.reason);
      console.log(JSON.stringify(entry,null,2));return;
    }
    if(command==='obligations'){
      if(args[0]==='retire'){assert(['discussion','requirements','design','tasks','analysis','approval'].includes(state.phase),'Retire only during planning');console.log(JSON.stringify(retireObligation(root,args[1],args.slice(2).join(' ')),null,2));event(state,'obligations','RETIRED',args[1]);}
      else console.log(JSON.stringify(obligations(root),null,2));return;
    }
    if(command==='domain') {
      const filename=path.join(spec,'domain.json');
      if(args[0]==='check') {
        let plan=null;if(fs.existsSync(path.join(spec,'traceability.json')))plan=analyze(root);
        const result=inspectDomain(root,plan,state.domainRequired);console.log(JSON.stringify(result,null,2));
        if(!result.ready)process.exitCode=1;return;
      }
      assert(['discussion','requirements','design','tasks','analysis','approval','planning'].includes(state.phase),'Business contract frozen; reopen planning before changing it');
      if(args[0]==='init') {
        assert(!fs.existsSync(filename),'Domain record already exists; read context before editing');
        write(filename,JSON.stringify(domainTemplate(),null,2));
      } else {
        assert(['save','reconcile'].includes(args[0])&&args[1],'Use domain save <json-file> or domain reconcile <json-file> <authorized impact reason>');
        const text=fs.readFileSync(path.resolve(args[1]),'utf8');assert(text.length<100000,'Business record exceeds 100k characters');
        const candidate=validateDomain(JSON.parse(text.replace(/^\uFEFF/,''))),previous=fs.existsSync(filename)?readJson(filename):null;
        let reconciliation=null;
        if(args[0]==='reconcile'){
          const reason=args.slice(2).join(' ').trim();assert(reason,'Reconciliation requires an explicit user-authorized impact reason');
          const receipt={version:1,at:new Date().toISOString(),reason,changes:previous?domainDelta(previous,candidate):[],beforeHash:previous?digest(JSON.stringify(previous)):null,afterHash:digest(JSON.stringify(candidate)),mechanism:'explicit-cli-action',identityVerified:false};
          const receiptPath='.harness/domain-reconciliations/'+randomUUID()+'.json';
          write(relativeFile(root,receiptPath),JSON.stringify(receipt,null,2));
          reconciliation={at:receipt.at,stage:'domain',status:'RECONCILED',detail:receiptPath+' | '+receipt.changes.length+' changes | '+reason};
        }else if(previous)assertDomainContinuity(previous,candidate);
        write(filename,JSON.stringify(candidate,null,2));
        if(reconciliation)state.history.push(reconciliation);
      }
      state.domainRequired=true;event(state,'domain','RECORDED','Business record saved; run domain check for gaps');return;
    }
    if (command === 'recover') { event(state, 'recovery', 'READY', 'Interrupted file transaction rolled back; resume run'); return; }
    if (command === 'switch' || command === 'route') {
      const offset = command === 'route' ? 1 : 0;
      if (offset) assert(Object.hasOwn(instructions, args[0]) || args[0] === 'review', 'Unknown routing stage');
      const route = { agent: args[offset], model: args[offset+1] || null };
      const inheritDefault = offset && route.agent === 'default';
      if (!inheritDefault) agentCommand(route.agent, route.model, 'probe', config().adapters);
      if (offset) {
        const cfg = config();
        if (inheritDefault) delete cfg.routes[args[0]];
        else cfg.routes[args[0]] = route;
        write(path.join(home, 'config.json'), JSON.stringify(cfg, null, 2));
      } else Object.assign(state, route);
      // Routing updates retain the current execution verdict.
      state.noProgress=0; // An explicit strategy change grants a new bounded repair attempt.
      delete state.repairProgress;
      state.history.push({ at: new Date().toISOString(), stage: 'routing', status: 'CHANGED', detail: command + ' ' + args.join(' '), ...route });
      save(state); report(state); return;
    }
    if (command === 'import') {
      assert(state.phase === 'discussion', 'Import before planning; reopen discussion with replan');
      assert(args[0], 'Specify an OpenSpec change, Spec Kit feature or Markdown specification directory');
      importSpec(args[0]); event(state,'import','RECORDED',path.resolve(args[0])); return;
    }
    if (command === 'change') {
      assert(args.join(' ').trim(), 'Describe the next change');
      state = archive(state, args.join(' ')); save(state); report(state); return;
    }
    if (command === 'replan') {
      if(state.contractHash){
        approved(state);
        state=reopenPlan(root,state,carryableChecks(state,allChecks(state)));
        save(state);report(state);return;
      }
      state.phase = 'discussion'; state.contractHash = null; state.testsHash = null;
      delete state.smallPlan;
      state.taskRuns=null;state.approvalReceipt=null;state.verifiedHash=null;
      event(state, 'plan', 'REOPENED'); return;
    }
    if (command === 'analyze') {
      const plan = analyze(root); state.coverage = plan.coverage; state.taskOrder = plan.order;
      save(state); report(state); console.log(JSON.stringify(plan, null, 2)); return;
    }
    if(command==='adopt-plan'){
      assert(['discussion','requirements','design','tasks','analysis'].includes(state.phase),'Adopt a plan only before approval');
      const plan=analyze(root);state.coverage=plan.coverage;state.taskOrder=plan.order;
      state.phase='analysis';event(state,'plan','IMPORTED','Existing plan validated; agent analysis and explicit approval still required');return;
    }
    if (command === 'approve') {
      assert(state.phase === 'approval', 'Plan must reach approval first');
      const plan = analyze(root);
      if(state.smallPlan)assertSmallScope(state,plan);
      const business=inspectDomain(root,plan,state.domainRequired);
      assert(business.ready,'Business coverage blocked: '+business.gaps.join('; '));
      state.contractHash = contractDigest(root);
      checkObligations(root);
      state.testsHash = testDigest(root, [...plan.checks,...inheritedChecks(root)]);
      state.approvalReceipt={version:1,at:new Date().toISOString(),contractHash:state.contractHash,testsHash:state.testsHash,mechanism:'explicit-cli-action',identityVerified:false};
      state.workflowProfile=profileFor();
      if(config().executionMode==='tasks'||state.smallPlan){
        assert(plan.trace.tasks.every(t=>t.files?.length&&t.checks?.length),'Task execution needs files and checks for every task');
        state.taskRuns=plan.order.map(id=>({...plan.trace.tasks.find(t=>t.id===id),status:'pending'}));
      } else state.taskRuns=null;
      state.regressionChecks ||= []; state.regressionHash = state.regressionChecks.length?testDigest(root,state.regressionChecks):null;
      state.coverage = plan.coverage; state.taskOrder = plan.order;
      save(state);
      const baseline = await verify(state, true);
      if (baseline === 'BLOCKED') { process.exitCode = 1; return; }
      state.phase = 'implementation';
      event(state, 'plan', 'APPROVED', 'Contract frozen, baseline recorded'); return;
    }
    if (command === 'recheck') {
      approved(state);
      state.phase = 'verification';
      save(state);
    } else if (command === 'discuss') {
      assert(state.phase === 'discussion' && args.length, 'Answer during discussion, or replan to reopen');
      fs.appendFileSync(path.join(spec, 'conversation.md'), '\n## User\n\n' + args.join(' ') + '\n');
    } else assert(command === 'run', help);
    await run(state);
    if (['BLOCKED','BUDGET_EXHAUSTED','NO_PROGRESS','NEEDS_REPLAN'].includes(state.status)) process.exitCode = 1;
  } catch (error) {
    if (error instanceof PauseRequested) return;
    if (error instanceof BudgetReached) {process.exitCode=1;return;}
    if (state && command!=='setup') event(state, state.phase, 'BLOCKED', error.message);
    throw error;
  } finally {
    fs.closeSync(fd); fs.unlinkSync(lock);
  }
}
if (process.argv[1] && fs.existsSync(process.argv[1]) && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
