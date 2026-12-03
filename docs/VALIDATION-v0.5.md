# TeImMo v0.5 — validation and release status

Date: 03 December 2026. Local Windows validation only. No global CLI installation, account-global skill installation, commit, push or GitHub publication was performed.

## Observed results

| Check | Result | Scope |
|---|---|---|
| Harness regression | 34/34 PASS | Existing loop/routing/recovery tests plus domain freeze, missing mappings, unresolved decisions, inherited cases and portable skill installation |
| Skill format | 8/8 PASS | Bundled skill-creator quick_validate, with PyYAML installed only in local test cache |
| Codex native invocation | PASS | $teimmo-brainstorm read the actual skill/references and preserved known room-booking decisions; asked about unresolved cancellation, concurrency and time boundaries |
| Antigravity native invocation | PASS with fallback | /teimmo-resume restored phase, roles, exclusions and open questions using file tools after command execution was unavailable |
| Domain-enabled project | PASS | Antigravity planned and implemented a pure JavaScript module from the synthetic idea; 4 AC, 3 cases, 4 runtime tests, two agent reviews |
| Missing mappings | Correctly BLOCKED | Before mapping the 3 cases, approve failed even though agent analysis had said the plan was complete |
| Frozen domain | PASS in regression | Changing/deleting the business record cannot reuse accepted evidence |
| Next change | PASS in regression | Inherits old decisions/cases and adds an unresolved impact-review question |
| Shared checkout | PASS in regression | Generated bridge contains no author-specific installation path; local ignored manifest resolves it |

The four product tests contain multiple assertions. They are not a measure of exhaustive application-level business coverage. The project is a small stateless function, while the room-booking scenario tests discussion/context restoration only; no booking product was built or certified.

## Failures found and interventions

1. Antigravity's first skill probe returned SUCCESS with an empty response after a command permission denial. This was not graded as success. The final probe used file-reading tools, preserved the same read-only restrictions and returned useful context plus an explicit note that live snapshot verification was unavailable.
2. Codex's context bridge command was also denied by the read-only evaluation host. It continued by reading the recorded project files. The skill pack now documents this fallback. It does not bypass host restrictions or silently claim that a blocked command ran.
3. Manual review before approval found a flawed assertion diagnostic in the generated parity test: String(input) invoked the object's coercion spy itself. Replacing only that diagnostic with a constant removed the false failure while preserving all behavior assertions. This demonstrates the need for assertion review beyond structural mapping.
4. Skill bridges originally embedded an installation path; they now use ignored .harness/skills.json so a teammate can relink from a different clone without editing generated skill source.

## Daily use assessment

Ready for supervised pilots on small, independently testable changes with Codex and Antigravity CLI. The chat layer now offers brainstorm/spec/plan/coverage/build/verify/resume/change and durable business records. It supports a more disciplined conversation than a single prompt but does not guarantee perfect memory, exhaustive cases or truthful approval citations.

Remaining limits: host UI autocomplete not visually checked; not all eight skills have live behavioral probes; confirmation/source fields are not machine-verified human approvals; structural case-to-check links cannot prove assertion quality; large/multi-module/multi-repo applications and Linux/macOS remain unvalidated; source context and full-file proposals have size/extension limits. A new cloned project cannot reconstruct all ignored local execution state from authored specs alone; existing-spec import and new planning are the supported path.

Prior v0.4 evidence covered live Antigravity repair, Codex handoff, model switching and package recheck (25 harness tests, 5 JavaScript groups, 22 Python tests). Those historical results are distinct from the new v0.5 live run.

## Evidence on the author's machine

- reports/regression-v05.txt
- reports/skills-validation-v05.txt
- reports/skill-codex-answer.json and skill-codex.log
- reports/skill-antigravity-initial-denial.log and skill-antigravity-retry.log
- reports/domain-gate-before-mapping.txt and domain-gate-mapped.json
- reports/domain-test-review-note.txt
- reports/domain-live-planning.log and domain-live-execution.log
- examples/domain-live/.harness/report.html

Local logs/examples/cache are intentionally excluded from Git and release archives. This document records validation scope for GitHub readers without publishing private local paths or raw conversations. Packaging evidence is recorded separately in reports/package-smoke-v05.txt and reports/release-v05.json after the archive check.

## Publication status

README and Vietnamese onboarding cover cloning, prerequisites, local setup, project skills, provider configuration, approval/repair/recovery, results and optional global installation. No public repository URL exists in this handoff; YOUR_REPOSITORY_URL is explicitly a placeholder. The code owner's license is still undecided and package private remains true. Resolve licensing and run a real-project pilot before describing this as a stable public release.

Official interfaces consulted: [Antigravity skills](https://antigravity.google/docs/skills), [Antigravity headless CLI](https://antigravity.google/docs/cli/headless/), [Codex skill invocation/evaluation](https://developers.openai.com/blog/eval-skills).
