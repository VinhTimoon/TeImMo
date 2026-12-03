# TeImMo 0.6 validation

Date: 03 December 2026. Local Windows, Node 24.18.0, Codex CLI 0.146.0. No global installation, commit, push or publication was performed. This release implements a subset of the comparative-review backlog; consult ROADMAP-STATUS-v0.6.md for remaining work.

## Observed results

| Check | Result | Scope |
|---|---|---|
| Harness regression suite | 50/50 PASS | Existing controller/domain/skill tests plus structured evidence, inherited checks, task handoff, source requests, budget, environment freshness and Python adapter |
| Original false-acceptance class | Correctly BLOCKED | Zero-exit command without declared test results cannot pass approval, even with an always-approving fixture reviewer |
| Evidence edge cases | PASS | Missing, duplicate, skipped, failed, zero and malformed results rejected; generic commands cannot satisfy behavioral AC |
| Accepted checks across revisions | PASS | Deterministic fixture carries active checks through three revisions; edited inherited test blocks approval |
| Task resume/model handoff | PASS | Deterministic fixture stops on budget, resumes next task with a new route/model without replaying accepted task |
| Source context | PASS | Vue/SQL text, nested instructions, partial file manifest and bounded source requests; common credential paths excluded |
| Python adapter | PASS | Real unittest pass, skip and failed subtest emitted correctly; no bytecode artifacts |
| Skill format | 8/8 PASS | Updated generated skills validated by skill-creator validator; not eight live behavioral evals |
| Live Codex planning | PASS after supervised correction | Analysis twice rejected flawed/inconsistent plans; the supervising agent reconciled them before approval |
| Live Codex implementation | PASS | One bounded task, 3 AC, seven named Node tests, task reviews and full integration reviews |
| Live injected-fault repair | PASS | Replaced product with a constant-zero stub; Codex repaired it, reviewer requested two additional regression tests; final nine tests across two checks pass |
| Acceptance integrity | PASS | Original acceptance file SHA-256 unchanged through fault injection and repair |
| Independent oracle | 768 cases PASS | Finite-number grid plus invalid types in all three positions, zero coercion calls; independent of generated acceptance assertions |
| Local package install | PASS | Archive installed into a disposable local prefix; packaged CLI help and deterministic task-delivery smoke run. Final archive/hash are in local release evidence |
| Antigravity 0.6 | NOT VALIDATED | Attempt in execution environment reported authentication timeout. User selected Codex-first testing; no further login action was taken |
| Linux/macOS and remote CI | NOT RUN | GitHub Actions matrix added for Windows/Linux/macOS with Node 22/24; configuration is not a green remote run |

## Live experiment and interventions

The sample is a pure `clamp(value,min,max)` ES module with finite primitive-number validation, reversed-bound errors and inclusive clamping. It has no API, database, browser, authentication, deployment or multi-module integration. It is not evidence of daily unattended reliability on large projects.

Codex `gpt-5.6-sol` created the initial planning artifacts and implemented the product. The model was switched at the analysis checkpoint to `gpt-5.6-luna`; the implementation stage retained a `gpt-5.6-sol` route, and reviews/repair used `gpt-5.6-luna`. This validates real model switching within Codex, not cross-provider handoff for 0.6.

The first plan invented an additional test-file/metadata deliverable. Analysis correctly found that the acceptance command merely searched metadata strings in that file without running it. Before approval the supervising agent removed the redundant requirement and replaced the metadata assertion with behavior assertions. The second analysis found the original brief still contradicted those corrected documents. The brief was reconciled, then the next analysis passed. No product implementation was supplied manually. These two interventions are part of the result, not omitted from an unattended-success claim.

The first implementation passed seven tests. The supervising agent then deliberately replaced the product with a constant-zero stub. Verification failed, Codex repaired it, and a reviewer requested extra validation-precedence cases for invalid lower/upper bounds. The repair added two tests through the additive regression protocol. The original acceptance file remained unchanged:

`CC1A39B8EEEE266268FF3AA033CA90890E63B10F972BA79395E8D186E6078044`

The experiment recorded 18 model calls and approximately 417 seconds of agent-call time across planning, corrections, implementation and injected-fault repair. This excludes human/research time and is not a normalized monetary-cost measurement or a competitor benchmark.

## Problems fixed during validation

- A Node test process could inherit `NODE_TEST_CONTEXT` from the harness test runner and skip running its own test files. The execution boundary now removes that private test-runner variable.
- Windows process-tree termination now has a bounded timeout and direct-child fallback that records incomplete tree termination as an execution error.
- Task acceptance now persists the next executable phase together with the accepted task, avoiding an intermediate global `complete` checkpoint.
- Status, locked status and context agree on environment-stale evidence. Inputs changing during verification/review cannot silently receive fresh acceptance.
- Named checks must cover their own task's criteria; a task cannot declare unrelated checks and still present local acceptance.
- Archived obligations can be explicitly retired with an impact reason; a later identical newly accepted check can create an active obligation rather than being hidden by the old retired record.
- Planning instructions now keep evidence metadata in check configuration and distinguish historical resolved findings from current blockers.

## Execution-environment issues

An initial Codex invocation inside the restricted execution environment could not locate its home directory. A read-only login-status check outside that environment confirmed the existing ChatGPT login; the live sample was recreated using the user's execution context, then ran successfully. The failed Antigravity invocation could not authenticate in its execution environment; this does not establish that the user's desktop account was logged out.

## Remaining acceptance limits

Structured output is evidence that the configured reporter emitted named outcomes. It does not make a forged reporter or an assertion such as `assert(true)` meaningful. Project test code and adapters remain part of the trust boundary. Include helper/adapter files in `check.files`; independently authored acceptance/property/mutation tests are still needed for stronger assurance.

Approval receipts explicitly set identityVerified=false. Source citations and CLI execution cannot prove a human made a decision. Task execution is sequential proposal/apply, not a native tool session or isolated worktree runtime. Context requests are bounded text reads, not semantic retrieval. Environment freshness covers declared files/tool information, not all live services. Historical execution state remains local; automatic legacy acceptance migration and full clone resume are not implemented.

## Evidence locations on the author's machine

- `reports/regression-v06.txt`, `reports/skills-validation-v06.txt`
- `reports/independent-oracle-v06.json`, `reports/acceptance-integrity-v06.json`
- `reports/package-v06.json`, `reports/package-install-final-v06.txt`, `reports/package-smoke-final-v06.json`, `reports/release-v06.json`
- `examples/codex-v06-native/.harness/`: planning/reanalysis/approval/implementation/repair logs, per-call responses, state, test output and manual-intervention record
- `examples/upgrade-live/.harness/`: failed environment-level provider attempts, kept distinct from the successful live sample

Raw conversations, examples, caches and local reports remain excluded from the release archive. This document records their verification scope for repository readers without publishing credentials or private transcripts.
