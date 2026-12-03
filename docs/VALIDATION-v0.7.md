# TeImMo 0.7 local validation — 2026-12-03

This is a supervised Windows qualification, not a claim that TeImMo is better than every compared framework or ready for unattended production delivery. No global installation, public publish, commit or push was performed. The final release source passed its local gates, while the isolated live Codex pilot ended **BLOCKED** after a later security review caused an over-restrictive Windows repair. These are separate outcomes.

## Real multi-module workload

The workload was an isolated copy of the existing TeImMo codebase at `examples/codex-v07-dogfood`, not a new single-function demo. The controller ran from the main checkout. The requested feature crossed four product files:

| Task | Implementation | Acceptance |
|---|---|---|
| T-01 | `dashboard-state.mjs`: persisted state/config, freshness, sanitization | Five named state tests |
| T-02 | `dashboard-ui.mjs`: rendering, filtering, refresh, escaping | Three named HTML tests |
| T-03 | `dashboard.mjs` and existing `cli.mjs`: HTTP composition, CLI lifecycle | Six real HTTP/CLI tests and the existing 54-test harness suite |

The supervising agent authored requirements, design, task boundaries and the original acceptance tests before implementation. Codex performed plan analysis, implementation/repair and separate specification/quality reviews using real authenticated CLI calls. Models `gpt-5.6-sol` and `gpt-5.6-luna` were switched/routed during the run. Full test logs and all proposals remain locally under the example's `.harness` directory. Those private run files are ignored by Git and excluded from the npm archive.

The controller was improved between resumed runs in response to observed failures. The supervisor also added a pre-read descriptor identity check to the live product and fixed compatibility with `replan`'s null task cursor in the release source. Consequently this is **not an autonomous fixed-version benchmark**. The release source is qualified separately from the pilot snapshot.

All three task checkpoints were accepted exactly once. Before deliberate fault injection, the pilot reached `complete/PASS`. The injected HTTP cache bug failed its named acceptance check. The repair restored `Cache-Control: no-store`; two subsequent verification passes were green with the original acceptance-test hash unchanged. Later reviews raised directory replacement and Windows symlink race concerns. The final attempted repair required `O_NOFOLLOW`, absent on this Windows Node runtime, so it broke the dashboard's normal operation and the pilot stopped at `verification/BLOCKED` after 58 Codex calls. The blocked pilot is retained as evidence, not described as a successful final run. [Publishable evidence summary](evidence/validation-v0.7.json). The full machine report remains local at `reports/release-v07.json`.

## Defects found and changes made

- A manual-refresh button used an inline handler that CSP would disable. Codex review rejected it, repair replaced it with a script-free GET link, and a frozen additive regression test was registered.
- Freshness was computed for active phases. Codex review rejected this because a Git/fingerprint error could hide running status. Repair limited freshness checks to completed runs and added a non-Git active-state regression test.
- The state reader checked a pathname around a separate read. Codex review found the replacement race; repair introduced bounded descriptor reads, identity/metadata checks and an additional regression test. The supervisor added rejection before any bytes are read from a substituted descriptor and independently tested it.
- A subsequent reviewer correctly rejected the first descriptor regression as insufficient: its mocked pathname-read API was no longer used. A further additive regression replaces the real path during `openSync`, asserts that the replacement hook executed, and checks that the identity guard rejects the file. The earlier frozen test is retained; its name alone is not treated as evidence that the race was exercised.
- A frozen weak regression caused repeated review rejection. TeImMo now supports a recorded supersession tied to a passing same-criterion replacement and the verified source hash. The old file still runs and stays immutable, while active coverage and review context identify its result as diagnostic rather than behavioral evidence. This resolves the contract conflict without silently deleting history.
- A later quality review found that validating only the file descriptor did not guard the `.harness` parent from replacement. The reader now checks the parent directory identity around state/config reads. The directory check uses stable identity fields so normal new call logs do not turn an active dashboard into `503`. Regression tests cover replacement during open and ordinary log creation during a read. This remains a local best-effort check rather than a portable `openat`-style guarantee against a hostile process that can repeatedly swap and restore directories between checks.
- A later repair tried to reject platforms without `O_NOFOLLOW`. It made the dashboard unusable on Windows and was rejected by the original acceptance checks. The release source retains descriptor identity checks, validates both parent-directory snapshots, and includes a Windows junction-swap test that confirms external bytes are rejected before read. This is still not a portable atomic no-follow guarantee.
- Real `replan` checkpoints persist `taskRuns: null`. The release viewer now treats that legacy/no-task cursor as an empty task list while continuing to reject other malformed array values. This was reproduced through the real CLI.
- Requested context was lost at a call-budget boundary. It now persists with stage/task/source identity and is discarded when source changes.
- One Windows checkpoint write hit `EPERM` while replacing `state.json`. Atomic writes now retry short-lived Windows `EPERM`/`EACCES`/`EBUSY` rename failures a few times, retaining the temporary-file cleanup and failing normally if the denial persists. A focused test simulates a one-time locked reader; this does not solve permanent filesystem permission mismatches.
- New approved files were mistaken for missing context. The prompt and range responses now identify them explicitly as files to create.
- Focused source was cut too early and integration reviews lacked test source. Product files, acceptance helpers and dependency outputs now receive priority; focused chunks can use 60k characters within the shared budget; manifests include total line counts.
- Regression derivation assumed a single test file. It now replaces one argv entrypoint while retaining frozen shared helper files.
- Native Windows execution could silently become read-only with ignored user config. Workspace mode now requires an explicit Windows backend; provider-declared blocked execution stops rather than masquerading as successful implementation.

## Verification boundaries

The release's `npm test` suite passed **89/89** tests covering the controller, business records, context/checkpoints, snapshot guards, evidence, dashboard lifecycle, actual HTTP requests and CLI serving. A separate supervisor-authored oracle, never supplied to the implementation agent, passed **10/10** groups including 100 source mutations producing STALE, corrupt/oversized config, a symlinked state directory, foreign/null origins, write-method rejection, redaction, escaping and CSP-compatible manual refresh. The 0.7.0 npm archive was installed into a fresh local prefix and its two-task fixture delivery plus HTTP dashboard smoke test passed. The [publishable evidence summary](evidence/validation-v0.7.json) is included with the source; full outputs remain local in `reports/unit-v07-release.txt`, `reports/dashboard-independent-release-v07.json` and `reports/package-smoke-v07.json`.

The dashboard was also queried over HTTP while the live harness held its execution lock. It showed actual task checkpoints without altering the run. **Visual browser verification was unavailable**: the browser tool returned `Local browser access is unavailable for this chat`. HTTP and HTML assertions do not prove layout, accessibility or browser interaction quality.

The full original acceptance test digest is retained in the final machine report, along with task acceptance counts, routes, per-check outcomes and the deliberate fault/recovery trace. Passing named tests do not establish exhaustive business coverage or prove that reporters cannot be forged.

## Native Codex limitation

PATH resolved Codex 0.146.0. With user configuration ignored, the nested session was read-only; explicitly selecting its configured elevated backend failed with `CreateProcessWithLogonW failed: 2`. The desktop bundled CLI was 0.173.0-alpha.4.1; its MXC probe failed with `native MXC is unavailable on this executor`. No full-access or sandbox-bypass fallback was used. The working live delivery path was the existing read-only proposal adapter, with file application and tests executed by the controller.

Snapshot/diff guard unit tests do not qualify native agent tool use. Native mode remains experimental and opt-in. See [configuration and limits](CODEX-WORKSPACE.md). Official references used for diagnosis: [Codex non-interactive mode](https://learn.chatgpt.com/docs/non-interactive-mode) and [Windows sandbox](https://learn.chatgpt.com/docs/windows/windows-sandbox). Installed CLI versions may differ from current documentation.

## Daily-use assessment

Suitable for supervised personal use on bounded, testable changes with Codex proposal mode, provided the user inspects review findings and final verification status. The live dashboard, persistent context and bounded repair/review loop are useful additions, and the real workload exposed defects that the earlier small demo did not. The pilot's final BLOCKED state prevents a stronger end-to-end qualification claim for this version.

Not yet qualified for unattended daily delivery across arbitrary agents/languages or large service-backed applications. Remaining priorities are a working native sandbox, current Antigravity qualification, a second external multi-module application with database/service dependencies, cross-OS CI, authenticated approval, semantic spec changes and reproducible cost/quality comparisons. Parallel/multi-repo execution and PR/deployment lifecycle remain unimplemented. See [roadmap](ROADMAP-STATUS-v0.7.md).

## Reproduce the portable checks

```sh
npm ci
npm test
npm pack --ignore-scripts
node cli.mjs --help
```

The local release pipeline additionally installs the archive into a fresh `.cache` prefix and exercises its delivery loop and dashboard using a deterministic adapter. That package smoke test is not counted as a live Codex run. The checked-in CI matrix is still configuration; it has not run remotely. Original code is now Apache-2.0. Public release still requires repository metadata and remote CI results.
