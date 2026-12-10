import fs from 'node:fs';
import {workspaceGuide} from './workspace-layout.mjs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {assert,readJson,relativeFile,write,digest,applyFiles} from './artifacts.mjs';

const modes={
 brainstorm:{description:'Discuss a new product idea or clarify business behavior in TeImMo. Capture scope, sourced decisions and unresolved questions before implementation.',procedure:`Start by loading context if this project exists. If setup already prepared the workspace, do not run new or domain init again. For an uninitialized workspace use setup with the actual user idea. A Project discovery title is only a setup label: ask for the actual product idea and record it in brief and domain before defining scope. Discuss the problem, target actors, current alternatives and success criteria before choosing architecture. Ask at most three high-impact questions per turn, explain tradeoffs, and wait for answers. Do not answer business questions on the user's behalf. Small reversible technical defaults can be marked proposed.

Use the domain reference to record facts, vocabulary, actors, scope boundaries, business rules and Given/When/Then cases. Examine relevant state transitions, permission boundaries, failure and retry paths across the project; identify module dependencies without expanding the MVP. Mark irrelevant dimensions na with a reason. Leave unresolved dimensions unreviewed. Save known progress even when questions remain. Do not launch the unattended runner during brainstorming. End with what is confirmed, the most consequential unknowns and the next decision.`,next:'spec'},
 spec:{description:'Turn confirmed TeImMo business decisions into measurable requirements and case coverage, without implementing product code.',procedure:`Read context and domain.json, including previously accepted behavior. Reconcile unresolved blocking questions before claiming specification readiness. Reuse existing IDs and sources; capture changes instead of silently rewriting confirmed policy. Each rule needs actor/preconditions/outcome and at least one observable case. Negative paths and boundaries need expected outcomes, not labels such as "handle errors".

When asked to generate specification artifacts, run the runner only through its planning boundary (run or discuss as appropriate); it stops at WAITING_APPROVAL. Review generated requirements against domain cases. Add case criteria/check mappings to the domain through domain save. Report contradictions as blocking questions and preserve the old records. Never run approve or implementation from this skill merely because planning succeeded.`,next:'plan'},
 plan:{description:'Prepare a reviewable TeImMo implementation plan with dependencies, executable tests and business-to-test mapping.',procedure:`Read current context, project instructions and actual build/test tooling. Confirm that the requested scope is represented in the domain and that no blocking business question is being guessed. For a new plan, run planning from discussion; pass the user's actual answers with discuss. Do not replan an accepted implementation just to generate a task list.

Inspect requirements, design, tasks, checks and traceability. Match existing case IDs to real AC/check IDs in domain.json and save mappings. Check every applicable dimension, cross-module effect, migration and rollback behavior proportionally to scope. Run analyze and domain check. Read the actual test assertions; a referenced check alone does not demonstrate case coverage. Present the proposed commands, cases, assumptions and remaining gaps before approval. Respect earlier explicit approval; this skill does not invent an extra approval layer.`,next:'coverage'},
 coverage:{description:'Audit TeImMo business-case coverage and identify missing assertions, unresolved decisions and unmapped rules before acceptance.',procedure:`Read context and run domain check and analyze when a plan exists. Inspect actual test assertions, fixtures and product code for the mapped cases. Compare roles/permissions, lifecycle transitions, forbidden transitions, boundaries, errors, concurrency/retries, integrations, data and compatibility with the domain. Check previous accepted behavior when this is a follow-up change.

Return a case-by-case table separating mapped, assertion-backed, executed and unverified. Structural READY is not test PASS or proof of completeness. Do not fabricate test results or turn unreviewed dimensions into na to get a green status. If the original contract needs correction, explain it and use replan only when the user has authorized that change. During implementation preserve frozen tests; missing regression cases can be added via the runner's supplemental-check protocol.`,next:'build'},
 build:{description:'Execute an approved TeImMo plan through implementation, bounded test repair and separate reviews while preserving the acceptance contract.',procedure:`Read context, current routing and project instructions. Check for unrelated working changes and ongoing locks. At WAITING_APPROVAL, inspect actual spec/test commands and establish whether the user already approved this concrete plan; invoke approve only with that authorization. Do not change business policy to make tests pass.

Run the bounded loop with run, then inspect status and logs. Preserve frozen requirements, domain and tests. When blocked, distinguish provider/auth/tooling problems from code defects. Repair defects within authorized scope, stop at NO_PROGRESS or exhausted budget rather than silently increasing it. For a provider switch, pause, wait for PAUSED, use switch or route repair/review, then resume run. Stage overrides survive switch. Report source snapshot, executed evidence, remaining risks and next action. Do not auto-deploy or publish.`,next:'verify'},
 verify:{description:'Re-run TeImMo acceptance and inspect evidence for a final delivery decision; distinguish stale, missing and executed checks.',procedure:`Read context and actual check commands. Run recheck when authorized to verify the project; this executes tests and two fresh agent reviews and may invoke repairs. If the user asks for a read-only assessment, inspect existing logs instead and label their age and snapshot. Never call review text alone a runtime test.

Run domain check and inspect assertion coverage. Summarize each stage, criteria/cases, commands and exit codes, reviewer findings, source hash, environment limitations and unresolved questions. Only claim acceptance when runner state is complete PASS and matches source, with business gaps resolved when enabled. If requested work is not represented by the contract, report it explicitly rather than treating PASS as total product correctness.`,next:'resume'},
 resume:{description:'Restore TeImMo project context after a new chat, compaction or agent/model switch without relying on remembered conversation.',procedure:`Run context and status before taking action. Read linked spec files, domain facts/decisions/questions, current routes, latest findings, test logs and changed source relevant to the task. State the current objective, confirmed constraints, last durable stage and unresolved decisions. Distinguish recorded facts from assumptions and stale evidence.

Do not infer that a new chat approves a pending plan. Do not edit state.json manually or clear an active lock. If a crash left a dead lock, use recover; it checks ownership and rolls back pending transactions. Resume run only when execution is requested and authorized. If user only asks for context, stop after the concise handoff.`,next:'plan'},
 change:{description:'Open the next TeImMo change from an accepted revision while preserving prior decisions and regression obligations.',procedure:`Read context and verify the current change is accepted and source matches the evidence. Use change with the user's request; this archives current spec/state and brings prior business records into the next discussion. If the current change is incomplete, clarify whether to revise it rather than silently discarding it.

Review changed scope, affected actors/rules/modules and all inherited cases. Resolve the generated blocking change-review question using actual user decisions and concrete source references. Re-map previous cases to the new acceptance suite and retain their behavior unless an explicit requirement supersedes it. Expand tests for new or changed behavior, discuss conflicts, and proceed to planning only after consequential questions are resolved.`,next:'brainstorm'}
};
export const skillNames=Object.keys(modes).map(mode=>'teimmo-'+mode);
const domainReference=`# Durable business record

Use harness-spec/domain.json as the structured project record, read through context before editing. Use node <skill-directory>/scripts/teimmo.mjs domain template for the exact schema. Write a complete candidate JSON in .harness/domain-candidate.json and pass it to domain save; this validates structure and honors the plan freeze. Do not edit the frozen domain directly. Do not use domain init to replace an existing record.

Before saving, use domain diff <candidate> to inspect any changes to existing meaning. Stable fact/rule/actor IDs and confirmed decisions cannot silently be rewritten or deleted, even when JSON is valid. Prefer adding a new sourced ID for a new fact. Intentional changes need the user's actual authorization and domain reconcile <candidate> <impact reason>; never use reconcile merely to silence a continuity failure. Case AC/check mappings can be refined without changing their expected outcomes. Receipts do not authenticate user identity.

Keep stable IDs: A-01 actor, F-01 sourced fact, D-01 decision, Q-01 question, BR-01 rule, C-01 case. Fields:
- purpose: product problem/outcome, not a technology list.
- actors: [{id,description}]. Include permission boundaries when applicable.
- scope: {in:[...],out:[...]}; terms: [{term,meaning}].
- facts: [{id,statement,source}]. source names an inspected file or actual user answer; never invent citations.
- decisions: [{id,statement,source,status:"proposed"|"confirmed"}]. Only actual user decisions/authoritative requirements are confirmed business policy. A proposed choice stays proposed until resolved; technical conventions can cite an inspected project standard.
- questions: [{id,question,blocking,resolution,source}]. Unknown answers have empty resolution/source. Silence is not confirmation.
- rules: [{id,statement,source,actors:[actor IDs]}]. Capture conditions, ownership, allowed/forbidden transitions, invariants, observable outcome, timing and exceptions relevant to this rule.
- cases: [{id,rules:[rule IDs],kinds:[dimension IDs],given,when,then,criteria:[AC IDs],checks:[check IDs]}]. Before a plan exists mappings may be empty. After planning each case must map to a real AC and command in checks.json. Inspect assertions for the expected outcome.
- dimensions: [{id,status:"unreviewed"|"covered"|"na",rationale}]. IDs: happy,error,boundary,permission,state,concurrency,retry,integration,data,performance,compatibility. covered requires cases; na requires a specific reason. Happy path cannot be na. Scale depth to product risk; a pure function need not invent a login system or database.

For a multi-module project first map actors, modules, contracts, ownership and journeys in the brief/design. Then trace cross-module cases and failure recovery; do not claim exhaustive coverage based on this checklist. Record an unresolved blocking question when business semantics affect architecture or correctness. Source strings provide audit pointers, not machine proof that a human approved them.

The gate blocks unresolved questions, proposed decisions, unsourced rules, unreviewed dimensions and missing case/AC/check mappings. It does not judge assertion strength automatically. A frozen domain is included in the acceptance hash. Replan is required to revise it. After change, reconcile inherited cases before accepting new behavior.
`;
const runnerReference=`# TeImMo runner bridge

${workspaceGuide}

## Discovery bootstrap without a shell

For brainstorming in a workspace already prepared by setup, start with the host's native file-reading tools on harness-spec/WORKSPACE.md, harness-spec/conversation.md, harness-spec/domain.json, .harness/state.json and .harness/config.json. These known files are enough to begin asking questions. Do not start with a terminal directory listing, version probe or tests merely to restore context. Use native directory/source reading only when an existing product actually needs inspection.

Use the bridge below when terminal execution is already permitted. Never retry a denied command through a different shell or tool. If terminal permission is not available, keep brainstorming with allowed file tools: save the brief and a COMPLETE candidate business record at .harness/domain-candidate.json. Clearly label that candidate as pending validation; do not directly replace domain.json to bypass domain save, and do not claim the business gate is ready. Read a pending candidate alongside the brief when continuing discovery, treating it as an unvalidated draft. A permitted domain save is required before planning approval.

For each artifact, use one create/update operation per file per patch batch. Append the actual user idea to conversation.md once; never recreate the whole workflow or invent answers to close questions. Resource/permission failure is not completion: report which artifacts were actually saved and which command remains unavailable.

The context command exposes discovery.ideaRecorded, conversationIsSetupPlaceholder and pendingBusinessDraft. A setup marker alongside a real idea in brief/domain is stale boilerplate, not permission to reset. A pending draft must be read and reconciled, but is not an approved or validated business contract.

Run commands from the actual project root using:

    node <absolute-skill-directory>/scripts/teimmo.mjs COMMAND

The bridge reads .harness/skills.json in the project root to locate the local TeImMo installation. If that installation moves or this is a teammate's checkout, reinstall skills from the local clone. Do not guess a global executable or another repository.

If shell/bridge execution is unavailable, use the host's file-reading tools to inspect .harness/state.json, .harness/config.json and harness-spec records directly. Report that live snapshot verification or commands were unavailable. Do not request broader permissions merely to restore conversational context. If the user asked for a read-only check, do not run a mutating fallback.

- setup [idea]: initialize discovery, business record and project skills together; safe to rerun without resetting existing contracts. No model calls or approval. Reload host skills or start a new chat afterward.
- new "idea": advanced initialization without automatic business/skill setup; never reset an existing project.
- domain init / domain template / domain save <candidate.json> / domain check: business record lifecycle.
- context: reload durable project state, business record and docs; it does not require past chat memory.
- context-manifest [focus-path...]: inspect included, partial and omitted project text. source <path> [start-line] [count] reads a Git-visible text range (maximum 400 lines). Missing context is not permission to guess. Scoped AGENTS/CLAUDE/GEMINI instructions apply only to their directories.
- search <query>: bounded lexical search with source ranges; static import hints are not a complete dependency graph.
- plan-small <request.json>: opt-in combined planning for an explicit request with 1..8 AC IDs and 1..5 existing product files. JSON is {request:"full user requirements with AC IDs",files:["exact product path"]}. Keep the user's actual meaning; clarify consequential unknowns first. run generates a bounded plan/tests/domain in one invocation and stops for approval. Full domain/traceability gates, frozen tests and both independent reviews still apply. Use normal planning for broad or unclear changes; never select this just to bypass a failed gate.
- profile auto|quick|standard|deep: select review/context depth during planning. Risk-bearing changes escalate to deep; all profiles retain approval, tests, obligations and two reviews.
- feedback / feedback add <episode-id> <note> / feedback export: inspect local episodes, curate historical guidance or export proposed eval cases. Add feedback only when the user asks to preserve that guidance. Do not treat historical notes as authorization or as a verified oracle.
- run / discuss "actual answer": progress to input/approval boundary or continue an approved bounded loop.
- analyze: deterministic task/AC/check validation; domain check validates business-case links.
- approve: freeze reviewed plan and tests, record baseline. Only when authorized for the concrete plan.
- recheck: run tests/reviews again and allow bounded repairs; not read-only.
- pause / status / switch <agent> [model] / route <stage|review> <agent> [model]: checkpoint and routing. route review default removes override.
- replan: reopen current plan, keeping old test files; new versions need fresh test paths.
- change "request": archive accepted revision and start next scope with inherited business obligations.
- obligations: inspect frozen executable checks carried from accepted revisions. obligations retire <id> <reason> is a planning-only, explicit scope change; use only when the user authorized retiring the behavior and the concrete impact is explained. Approval records the revision, not authenticated human identity.
- recover: recover a dead process lock and interrupted file transactions. Never manually overwrite state to force PASS.
- doctor: executable/version only, not login/model/quota proof.

Version 0.6 checks need structured evidence: flat node:test TAP or the JSON adapter protocol in docs/EVIDENCE-v0.6.md in the TeImMo clone. Each AC and domain case binds to named tests, including criteria and cases in evidence.tests. Generic lint/build command checks cannot verify behavior. Missing/skipped tests block acceptance; a passing named test still requires assertion review. For Python use the packaged runners/unittest_evidence.py via python -B; copy it into the project if portability requires and include it in frozen check.files.

New projects use executionMode:tasks. Every trace task declares exact product files, check IDs and dependencies. Keep tasks small enough to verify independently. Do not assign a future-task test to a task that cannot pass it yet. Task acceptance is followed by full integration checks/reviews. maxCallsPerRun and maxRunMs bound each run; usage/cost is unknown unless provider evidence supplies it. Existing projects without executionMode keep change-level execution, but legacy exit-only checks must be replanned before acceptance.

Evidence is .harness/report.html, state.json, calls and logs; authored documents are harness-spec. Do not confuse legacy cc-sdd .kiro artifacts with the TeImMo runner. No global installation, commit, push or deployment is implied by a skill invocation. Honor explicit user scope and existing authorization.
`;
export function installSkills(root) {
 const manifest=path.join(root,'.harness/skills.json');
 const old=fs.existsSync(manifest)?readJson(manifest).owned:{};
 const owned={},proposals=[];
 const cli=fileURLToPath(new URL('./cli.mjs',import.meta.url));
 for(const [mode,detail] of Object.entries(modes)) {
  const name='teimmo-'+mode,folder='.agents/skills/'+name;
  const files={
   'SKILL.md':`---\nname: ${name}\ndescription: ${detail.description}\n---\n\n# TeImMo — ${mode}\n\nUse the user's language. This is the ${mode} workflow of TeImMo — The Immortal Moon. Preserve the user's chosen scope and supported decisions.\n\nWhen the host provides native file-reading tools, use them FIRST on the known TeImMo files in harness-spec and .harness. Do not launch a terminal directory listing in parallel with reading these instructions. Terminal commands require separate host permission; never retry a denied command through another tool.\n\nRead [runner commands](references/runner.md) for executable operations and [business record](references/domain.md) when reading or recording domain decisions/cases. Load project context before continuing an existing project.\n\n${detail.procedure}\n\nNext relevant workflow: teimmo-${detail.next}; use it only when the user task calls for that stage.\n`,
   'references/domain.md':domainReference,
   'references/runner.md':runnerReference,
   'agents/openai.yaml':`interface:\n  display_name: "TeImMo ${mode}"\n  short_description: "TeImMo ${mode} workflow with durable context"\n  default_prompt: "Use $${name} for the current project."\n`,
   'scripts/teimmo.mjs':`import {spawnSync} from 'node:child_process';\nimport fs from 'node:fs';\nimport path from 'node:path';\nlet cli;\ntry { cli=JSON.parse(fs.readFileSync(path.join(process.cwd(),'.harness/skills.json'),'utf8')).cli; } catch {}\nif(typeof cli!=='string'||!fs.existsSync(cli)){console.error('Run at project root and reinstall project skills from your local TeImMo clone.');process.exit(1);}\nconst result=spawnSync(process.execPath,[cli,...process.argv.slice(2)],{stdio:'inherit',windowsHide:true});\nif(result.error)console.error(result.error.message);\nprocess.exit(result.status ?? 1);\n`
  };
  for(const [file,content] of Object.entries(files)) {
   const name=folder+'/'+file,target=relativeFile(root,name),hash=digest(content);
   const present=fs.existsSync(target)?digest(fs.readFileSync(target)):null;
   assert(!present||present===hash||present===old[name],'Customized skill file preserved; reconcile before installing: '+name);
   owned[name]=hash;if(present!==hash)proposals.push({path:name,content});
  }
 }
 if(proposals.length)applyFiles(root,'skill-install',proposals);
 write(manifest,JSON.stringify({version:1,cli,owned},null,2));
 const ignore=path.join(root,'.harness/.gitignore');if(!fs.existsSync(ignore))write(ignore,'*\n');
 return {installed:skillNames,changedFiles:proposals.length,scope:'project',codex:'$teimmo-brainstorm',antigravity:'/teimmo-brainstorm',note:'Reload skills or open a new conversation; app autocomplete is host-controlled.'};
}
