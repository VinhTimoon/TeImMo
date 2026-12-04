# TeImMo — The Immortal Moon

**Keep business decisions, project context and delivery evidence connected across chats and agents.**

TeImMo is a local development harness with reusable chat skills and a bounded delivery loop. Start with an idea or an existing Git project, discuss business behavior, define executable acceptance checks, implement, repair failures and review the result. Decisions and cases live in project files so another chat or agent can reload them.

**Status: experimental v0.7.7, for supervised personal development.** [Skill/native validation](https://github.com/VinhTimoon/TeImMo/blob/main/docs/VALIDATION-v0.7.7.md) separates native menu registries, live skill calls and Codex workspace execution from untested GUI rendering and Antigravity native execution. The [fixed-package greenfield benchmark](https://github.com/VinhTimoon/TeImMo/blob/main/docs/P0-FIXED-BENCHMARK.vi.md) and [0.7.6 evidence](https://github.com/VinhTimoon/TeImMo/blob/main/docs/evidence/validation-v0.7.6.json) remain separate historical workloads. [Source](https://github.com/VinhTimoon/TeImMo) · [npm package](https://www.npmjs.com/package/teimmo). Global installation is optional; the maintainer's machine is tested with disposable local prefixes.

[Hướng dẫn đầy đủ tiếng Việt](https://github.com/VinhTimoon/TeImMo/blob/main/docs/USER-GUIDE.vi.md) · [Bắt đầu nhanh](https://github.com/VinhTimoon/TeImMo/blob/main/docs/GETTING-STARTED.vi.md) · [Business record](https://github.com/VinhTimoon/TeImMo/blob/main/docs/BUSINESS-CONTEXT.md) · [Architecture and sources](https://github.com/VinhTimoon/TeImMo/blob/main/docs/INTEGRATIONS.md) · [P0 benchmark](https://github.com/VinhTimoon/TeImMo/blob/main/docs/P0-FIXED-BENCHMARK.vi.md) · [Công bố GitHub](https://github.com/VinhTimoon/TeImMo/blob/main/docs/RELEASING.md)

## What is different from a prompt collection?

- Eight discoverable skills have specific entry conditions, outputs and handoffs.
- A durable business record distinguishes facts, proposed/confirmed decisions, unresolved questions, rules and Given/When/Then cases.
- Deterministic gates check rule → case → acceptance criterion → executable check links and require a reason for non-applicable dimensions.
- Approval freezes the spec, business record and original tests. The runner executes checks, sends failure evidence to repairs and requests separate specification and quality reviews.
- Checkpoints, routing, logs and an HTML report make agent/model changes and stale evidence visible.

These mechanisms reduce omissions; they do not guarantee exhaustive business coverage or replace a human reading the assertions and reviewing the code.

## Greenfield planning and recovery in 0.7.6

Start from `new "your idea"`, enable `domain init`, install skills and `run`; answer consequential questions before approving a plan. Planning agents maintain the validated business record and choose concrete technical interfaces before implementation exists. Technical plan contradictions can return to design/tasks within a bounded budget; unanswered business questions require a decision.

| Stage | Reviewable output |
|---|---|
| Discussion | Brief, sourced facts, decisions and open questions |
| Requirements/design | Measurable AC IDs, scope and concrete interfaces |
| Tasks/analysis | Executable named tests, frozen dependencies, task boundaries and traceability |
| Approval | Explicit local receipt freezing the contract and declared test files |
| Implementation/repair | Proposed product files, actual failing/passing checks and bounded retries |
| Reviews/acceptance | Specification and quality findings, source-bound evidence and final verdict |

Malformed model JSON is retried without applying it; provider failures still stop. Deterministic business mapping gaps return to analysis before approval. New projects allow 900 seconds per provider call and enable bounded repair of test timeouts; execution/termination errors still block. Test-path literals referenced by runners/helpers must be included in the frozen file list. Review dynamic test dependencies manually. [Crash recovery](https://github.com/VinhTimoon/TeImMo/blob/main/docs/RECOVERY.md) preserves post-crash user edits instead of silently overwriting them.

## Version 0.6 upgrade

New projects execute bounded tasks with exact file boundaries, named test evidence and durable task checkpoints. Accepted executable checks carry forward across changes. Context reports included/partial/omitted files and supports additional source ranges; UTF-8 source is no longer limited to a short list of language extensions.

Read [evidence formats, task contracts and migration](https://github.com/VinhTimoon/TeImMo/blob/main/docs/EVIDENCE-v0.6.md) before upgrading a 0.5 project. Exit-only checks are deliberately rejected rather than silently treated as behavior verification. A named passing test still needs assertion review; reporter output can be wrong or fabricated. Approval receipts do not authenticate a human.

## Automatic HA and ten-minute soak pilot

The local 0.7.2 controller now reports RUNNING before long verification. A supervised Patroni3/etcd3 pilot exercised automatic elections, primary/DCS network partitions, and an independent ten-minute write load. Codex implemented REST-authoritative migration selection and client I/O deadlines; Antigravity analyzed/reviewed them. See [measured HA outcomes and limits](https://github.com/VinhTimoon/TeImMo/blob/main/docs/AUTOMATIC-HA-PILOT.vi.md). These are project-level pilot changes, not a production HA manager embedded in TeImMo.

## Live-write, failover and PITR pilot

The isolated resilience extension exercised active writers during migration, fenced manual promotion with interrupted-migration retry, and physical backup/WAL PITR on both sides of a schema migration. Codex implemented the runner and Antigravity reviewed it. See [measured results, interruptions and limits](https://github.com/VinhTimoon/TeImMo/blob/main/docs/POSTGRES-RESILIENCE-PILOT.vi.md). This is supervised development evidence, not automatic production HA qualification.

## PostgreSQL scale and restore pilot

The scale extension exercised one million rows, eight concurrent migration processes, logical backup/restore and connection-loss rollback. Codex fixed a reproduced migration race; Antigravity reviewed it. See [scale results and limits](https://github.com/VinhTimoon/TeImMo/blob/main/docs/POSTGRES-SCALE-PILOT.vi.md). This does not qualify unattended production migrations.

## PostgreSQL and migration pilot

A supervised isolated PostgreSQL16.4/Alembic workload completed upgrade/downgrade, transactional failure rollback, API publication and concurrency checks with Codex implementation and Antigravity reviews. A controlled authorization failure was repaired with approved tests unchanged. See [PostgreSQL pilot and daily-use limits](https://github.com/VinhTimoon/TeImMo/blob/main/docs/POSTGRES-MIGRATION-PILOT.vi.md).

## External SQLite pilot

A supervised Flaskr pilot from the official Flask repository completed with Codex implementation, Antigravity repair/reviews and real file-backed SQLite tests. The pilot exposed and fixed unittest-discovery regression derivation. See [external pilot findings and limits](https://github.com/VinhTimoon/TeImMo/blob/main/docs/EXTERNAL-SQLITE-PILOT.vi.md). This adds reference-application evidence; it does not qualify arbitrary database workloads.

## Version 0.7.1 recovery fix

Approved plans can be reopened from BLOCKED with archived evidence, inherited acceptance obligations and crash recovery. See [recovery procedure](https://github.com/VinhTimoon/TeImMo/blob/main/docs/RECOVERY.md). A contradictory additive regression requires an explicit planning decision and replacement coverage; original checks stay protected.

## Version 0.7 upgrade

- A [read-only local dashboard](https://github.com/VinhTimoon/TeImMo/blob/main/docs/DASHBOARD.md) exposes live persisted stages, task filters, evidence, stale status and agent/model routes without acquiring the execution lock.
- `adopt-plan` validates a plan authored in chat, then requires agent analysis and explicit approval. Test helpers and dependency source are prioritized in task context.
- Additive regression checks support acceptance entrypoints with shared frozen helper files.
- [Experimental Codex workspace mode](https://github.com/VinhTimoon/TeImMo/blob/main/docs/CODEX-WORKSPACE.md) collects actual changes from independent source snapshots. The desktop-bundled CLI with an explicit elevated sandbox passed a local edit/test probe; qualification is specific to that executable/backend. Proposal mode remains the default. No sandbox bypass is used.

Automatic semantic spec merging, authenticated approval UI, parallel writers and normalized model-cost accounting remain unimplemented. The [first public CI](https://github.com/VinhTimoon/TeImMo/actions/runs/47167594102) passed all six Windows/macOS/Linux × Node 22/24 jobs after fixing path aliases, with 123 test cases (two platform-specific cases skipped on Unix). This is fixture/package qualification, not proof of live native agent support on every OS.

## Prerequisites

- Node.js **22+**, npm and Git on PATH.
- Python **3.12** for the full contributor test suite and Python test adapters; a Node-only product does not require a Python wrapper.
- An authenticated coding-agent CLI. Codex uses `codex`; Antigravity uses **`agy`**, distinct from the desktop App or IDE.
- The project's own compiler/runtime and test dependencies. TeImMo does not install every language toolchain.

Use the provider's official installation/login flow: [Codex](https://developers.openai.com/codex/cli/), [Antigravity](https://antigravity.google/docs/getting-started). Never put access tokens in project JSON or commit provider credentials.

## Install from npm

**One-command workspace setup (0.7.8+):** from the folder you want to work in, run `teimmo setup`. It prepares Git if necessary, a discovery record, the business gate and all eight project skills. An idea is optional: `teimmo setup "Your actual idea"`. Rerunning setup preserves existing decisions, configuration and checkpoints; it does not approve or run a plan.

Without a global installation, use `npx --yes teimmo@latest setup`. This executes the npm version from npm's cache; if you clear/move that cache, rerun setup to relink the skill bridge. With a local dependency use `npx teimmo setup` after updating that dependency to 0.7.8+. Installing TeImMo alone does not inject skills into every workspace automatically.

Open this product folder in Codex or Antigravity, reload skills/start a new chat, then send `$teimmo-brainstorm Your idea...` in Codex or `/teimmo-brainstorm Your idea...` in Antigravity. No model quota is used during setup. If discovery was initialized without an idea, the agent asks for your actual goal before defining scope.

The npm archive contains only the harness runtime, generated-skill support, dashboard, Python evidence adapter, README and licensing files. It has no production dependencies and includes no contributor tests, benchmarks, research docs, source scripts, cc-sdd or legacy workflow. The full contributor material remains on GitHub.

New projects receive `harness-spec/WORKSPACE.md` with the stage/output map. Private call artifacts are grouped under `.harness/calls/<stage>/`; the design must define a concrete product module/file tree before tasks implement it. Existing projects retain prior evidence paths; `stageFolders: true` opts future calls into grouping. Product directories follow the actual language/framework and are created for approved files, not as empty workflow folders.

Requires Node.js 22+, npm and Git, plus your own authenticated agent CLI and product toolchain:

```sh
npm i -g teimmo
teimmo --help
```

Start in a new project directory:

```sh
mkdir my-app
cd my-app
git init
teimmo setup
teimmo doctor codex
teimmo status
```

The runner asks for consequential answers and stops for approval before implementation. Review the actual plan/tests before `teimmo approve`, then `teimmo run`. Authentication and model quota belong to your agent provider; installing TeImMo does not install or log into Codex/Antigravity. Skills remain project-local; open that product directory in your agent app.

For a project-local installation use `npm i -D teimmo` and `npx teimmo --help`. You can then replace `teimmo` above with `npx teimmo` from the product's Git root. Keep TeImMo's installed location available for skill bridges, and reinstall project skills after moving it. See the [full guide](https://github.com/VinhTimoon/TeImMo/blob/main/docs/USER-GUIDE.vi.md) for agent routing, native mode and recovery.

## Install from GitHub for development

Clone the source repository:

```sh
git clone https://github.com/VinhTimoon/TeImMo.git TeImMo
cd TeImMo
npm ci
npm test
node cli.mjs --help
```

Start locally first. No global install is needed to use project skills. Keep the clone in a stable location; the project's ignored local manifest records its location for skill bridges.

## First project — Windows PowerShell

Run the first line from the TeImMo clone. Choose your own project directory in the second line; this example creates a new one.

```powershell
$teimmoCli = (Resolve-Path .\cli.mjs).Path
New-Item -ItemType Directory -Force D:\Projects\my-app | Out-Null
Set-Location D:\Projects\my-app
git init
node $teimmoCli new "A short description of the product idea"
node $teimmoCli domain init
node $teimmoCli skills install
node $teimmoCli doctor
```

For an existing project, `Set-Location` to its Git root and run the same commands. `new` refuses to overwrite an existing TeImMo project. If creating a project inside another Git checkout, initialize the intended nested checkout explicitly or choose a directory outside it.

On macOS/Linux, use an absolute path such as `node /path/to/TeImMo/cli.mjs` with the same commands. Cross-platform behavior has not yet been live validated.

Open **that project folder** in Codex or Antigravity, then start a new conversation/reload skills. Ask:

```text
Codex:       $teimmo-brainstorm I want to clarify this product's users and business rules.
Antigravity: /teimmo-brainstorm I want to clarify this product's users and business rules.
```

Skills install to `.agents/skills/teimmo-*` in the project. They are not installed to your account globally. The host controls menus and autocomplete; `@` is not a portable TeImMo command prefix. If a skill does not appear, verify the project root, reload/start a fresh conversation, or explicitly ask the agent to read its `SKILL.md`.

## The chat workflow

| Skill suffix | Purpose | Durable result |
|---|---|---|
| `brainstorm` | Clarify problem, actors, scope, alternatives and consequential unknowns | Brief/conversation and sourced domain decisions/questions |
| `spec` | Define measurable behavior from confirmed policy | Requirements and business cases |
| `plan` | Design components, tasks, dependencies and tests | Design/tasks/checks/traceability, case mappings |
| `coverage` | Inspect missing cases and actual assertions | Gaps separated from structural mapping and runtime evidence |
| `build` | Execute an approved plan and bounded repairs | Product files, test logs and reviews |
| `verify` | Recheck and assess acceptance | Snapshot-bound PASS/FAIL with remaining limits |
| `resume` | Reload context after switching chat/agent | Current stage, constraints, routing and unresolved decisions |
| `change` | Start the next accepted change | Archived revision and inherited regression obligations |

Prefix a suffix with `teimmo-`, e.g. `$teimmo-coverage` or `/teimmo-coverage`. Skills support natural conversation; you do not have to remember a sequence of raw CLI commands. Brainstorm asks a few relevant questions at a time and saves partial knowledge. It must not invent a cancellation/refund/permission rule just to advance.

The headless runner and the chat skills share project artifacts. The chat agent can discuss and maintain the domain, while `run` invokes configured provider CLIs for planning/delivery. This can use a second agent process and provider quota even if your chat is already inside an agent app. The outer skill must respect the user's authorization and current stage.

## Configure agents and models

Use a model identifier your account supports. Replace `MODEL_ID` in these examples; it is not a real model name.

```powershell
node $teimmoCli switch codex MODEL_ID
node $teimmoCli route review antigravity MODEL_ID
node $teimmoCli status
```

`agy models` lists Antigravity models. `doctor` checks binary availability/version only; it does **not** prove login, model entitlement or remaining quota.

For this personal pilot use `gemini-4-hydrogen-low` for Antigravity tests to conserve the Pro account's usage. Model IDs must match `agy models`; display labels and abbreviated names are not interchangeable. This preference does not change global provider settings. Start with `status` and `context` for read-only inspection: `status` no longer writes locks or refreshes report files.

If a CLI is outside PATH, add `executables` to `.harness/config.json` without removing its other keys:

```json
{
  "executables": {
    "antigravity": "C:/absolute/path/to/agy.exe"
  }
}
```

The personal test machine's `.cache/antigravity-cli/agy.exe` is not included in a GitHub clone or npm archive. New users need their own official CLI installation. Windows `.cmd`-only providers may require an argv adapter targeting Node plus the provider's JavaScript entry point; the runner does not use a shell to interpolate prompts.

`switch` changes the default. Stage overrides remain until removed with `route review default` or `route repair default`. Use `status` to inspect both. Available adapters: Codex, Antigravity, Claude Code, Gemini CLI and OpenCode. Only Codex and Antigravity have live-provider evidence.

## Planning, approval and execution

For direct CLI use:

```powershell
node $teimmoCli run
node $teimmoCli discuss "Actual answers to the questions"
node $teimmoCli analyze
node $teimmoCli domain check
```

Planning stops at `WAITING_APPROVAL`. The business gate must be ready before approval. The chat skills help you prepare and save `domain.json`, then map each case to the real AC/check IDs generated by planning. Inspect the actual requirements, cases and test assertions, not just the green mapping result.

```powershell
node $teimmoCli approve
node $teimmoCli run
node $teimmoCli status
```

Approval runs a baseline and freezes the contract. Baseline failure can be expected before product implementation. Infrastructure errors block execution. Failed tests/reviews feed bounded repair; missing regression coverage may be added through new frozen tests, while original tests remain unchanged.

`recheck` executes tests/reviews again and can run repairs. It is **not** read-only. `context` and `status` are the appropriate inspection commands. `run` on an unchanged completed snapshot can reuse existing evidence. A source change while paused at review forces tests to run again.

## Where results live

```text
your-project/
  .agents/skills/teimmo-*/  Chat workflows and runner bridges
  harness-spec/
    conversation.md       Idea and user answers
    domain.json           Facts, decisions, questions, rules and cases
    brief.md              Product scope and assumptions
    requirements.md       AC identifiers and expected behavior
    design.md             Components and interfaces
    tasks.md              Task identifiers and dependencies
    checks.json           Executable acceptance commands
    traceability.json     Task/AC/check links
  .harness/
    config.json           Provider routing and bounded execution settings
    state.json            Durable stage/checkpoint state
    report.html           Stage results, routing, business gaps and test links
    calls/ logs/ archive/ Local evidence and accepted revisions
```

Open `.harness/report.html` in a browser. Commit reviewed `harness-spec`, skills and tests as appropriate for your project; `.harness` is ignored because it contains local state and potentially sensitive prompt/log context. Skill bridges resolve the installation through ignored `.harness/skills.json`: teammates run `skills install` using their own clone to establish that local link. Never overwrite personalized skill edits blindly; the installer refuses modified owned files.

## Continue after interruption or a new chat

Use `$teimmo-resume` / `/teimmo-resume`, or:

```powershell
node $teimmoCli context
node $teimmoCli pause
# Wait for PAUSED, then change routing and run again.
node $teimmoCli switch antigravity MODEL_ID
node $teimmoCli run
```

`recover` releases only a dead-process lock and restores interrupted file transactions. It refuses a live or uncheckable owner. Do not delete locks or edit state to force PASS. Resolve `NO_PROGRESS` / `BUDGET_EXHAUSTED` by inspecting evidence and correcting the cause, rather than silently increasing the budget.

After an accepted change, `change "next request"` archives the revision and brings business records forward with a blocking impact-review question. Re-map old cases into the new test suite and review behavior changes explicitly. `replan` reopens the current contract; it is not the same as starting a new accepted change.

## Optional global CLI and updating

After evaluating your local pilot, install or update the registry CLI:

```sh
npm install --global teimmo
teimmo --help
```

Both `teimmo` and the legacy alias `sddh` invoke the same CLI. This does not install account-global chat skills; install project skills separately. No global installation has been performed by this repository's validation work.

To update a registry installation use `npm i -g teimmo@latest` (or `npm i -D teimmo@latest` for a local dependency), review the new version and run `teimmo skills install` in each project to refresh bridges. Clone users update their checkout, run `npm ci` and `npm test`, then invoke that clone's CLI. Keep old evidence and customizations; the skill installer refuses to overwrite customized files. Uninstall the global CLI with `npm uninstall -g teimmo`; project skill files and durable evidence require a separate, deliberate cleanup. For release verification use `npm pack --ignore-scripts` and install the archive into a disposable local prefix.

## Limits and release status

- A business gate is enabled by `domain init/save`; older projects without it remain compatible. Follow the first-project instructions to enable it. A source citation is recorded text, not proof of human approval.
- Structural links do not prove assertion strength or exhaustive case coverage. Reviews can share model blind spots. Apply the checklist proportionally to risk.
- One active change per checkout; whole-file text proposals; bounded UTF-8 source context with explicit omissions/range requests. Binary/oversized files, large-repository retrieval, multi-repo orchestration and unattended production operation are not validated.
- Source hashes cover ordinary Git-visible files and spec files, not ignored databases/services. Symlinks/submodules are not supported by the snapshot implementation.
- No deployment automation or normalized monetary cost accounting. Test commands execute with your user permissions.
- Codex/Python and Antigravity/JavaScript demos are small. Chat probes validate selected behaviors, not every skill on every UI. App autocomplete has not been visually tested.

The npm core has no production dependencies. cc-sdd 3.1.0 is an optional source-development dependency for the legacy workflow, retains its MIT attribution in [NOTICE](NOTICE), and is excluded from the npm runtime. Other framework mechanisms are independently implemented and documented in [INTEGRATIONS](https://github.com/VinhTimoon/TeImMo/blob/main/docs/INTEGRATIONS.md). Original TeImMo code is licensed under [Apache-2.0](LICENSE). Publishing targets the public npm registry explicitly; repository source and runtime package have different file lists. See [contributing](https://github.com/VinhTimoon/TeImMo/blob/main/CONTRIBUTING.md), [security](https://github.com/VinhTimoon/TeImMo/blob/main/SECURITY.md) and [release procedure](https://github.com/VinhTimoon/TeImMo/blob/main/docs/RELEASING.md).

## Comparative assessment

See [the detailed Vietnamese comparison](https://github.com/VinhTimoon/TeImMo/blob/main/docs/TEIMMO-COMPARISON.vi.md) of TeImMo 0.5 with 11 SDD entries and 7 harness entries (16 unique repositories). It separates upstream documentation from local evidence, documents a synthetic false-acceptance probe, and proposes prioritized improvements and a fair benchmark. TeImMo has not demonstrated superiority over those projects.
