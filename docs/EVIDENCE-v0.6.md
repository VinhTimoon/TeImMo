# TeImMo 0.6: evidence, tasks and migration

TeImMo 0.6 binds declared acceptance criteria and business cases to **named executed tests**. It rejects missing, skipped, duplicate and empty structured results. Passing tests do not prove that assertions are meaningful, that the reporter is truthful, or that all requirements were discovered. Review assertions and use independent acceptance cases where the risk warrants it.

## Node.js example

Use flat top-level `node:test` tests and their exact names:

```js
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {total} from '../product.mjs';
test('sums nonnegative values', () => assert.equal(total([2,3]), 5));
```

`harness-spec/checks.json`:

```json
[
  {
    "id": "sums",
    "argv": ["node", "--test", "--test-reporter=tap", "tests/acceptance.mjs"],
    "files": ["tests/acceptance.mjs"],
    "evidence": {
      "format": "node-tap",
      "tests": [
        {"id":"sum-test","name":"sums nonnegative values","criteria":["AC-01"],"cases":["C-01"]}
      ]
    }
  }
]
```

Each AC coverage row must point to a check with a named test carrying that AC. Each domain case must have named tests carrying its case ID and every mapped AC. Cases are optional only when the project has no domain record. A test can cover several AC/cases, but the assertion review must justify that mapping.

The built-in TAP parser deliberately rejects nested suites/count mismatches. Use flat tests or a JSON adapter. A command that exits zero without producing the declared tests is `BLOCKED`; it is not a verified behavior. A nonzero process exit is a test failure, allowing repair; unavailable execution and invalid evidence block instead of encouraging speculative code changes.

## Other languages and Python

Any language can provide an adapter emitting exactly one JSON line on stdout:

```json
{"teimmoEvidence":1,"tests":[{"id":"sum-test","status":"passed"}]}
```

Use `evidence.format: "json"`; map stable IDs in `evidence.tests`. Allowed statuses are `passed`, `failed`, `skipped`; missing declared IDs are `not-run`. All reported tests must pass, including extra tests. Return a nonzero exit code on failures. Generate results from the real framework result objects, never from an agent's summary. The generic protocol is an integration contract, not proof every language adapter has been validated.

For Python unittest, TeImMo ships `runners/unittest_evidence.py`. It records successes, failures/errors, skips, expected failures, unexpected successes and failed subtests:

```sh
python -B /absolute/TeImMo/runners/unittest_evidence.py tests --pattern test_acceptance.py
```

Test IDs are unittest IDs such as `test_acceptance.SumTests.test_positive`. For a portable project copy the runner into a project tooling directory and list it alongside the tests in `check.files`, so the acceptance contract freezes the adapter too. `-B` prevents bytecode artifacts from changing the workspace snapshot. Framework reporters remain trusted project code; use external/hidden tests to reduce shared-oracle bias.

Lint/build checks can declare `kind: "command", purpose: "Type checking"`. They record exit status but cannot satisfy business criteria by themselves.

## Task execution

New projects default to `executionMode: "tasks"` in `.harness/config.json`. Each trace task adds exact relative product paths and check IDs:

```json
{"id":"T-01","criteria":["AC-01"],"dependsOn":[],"files":["product.mjs"],"checks":["sums"]}
```

The controller runs a task, its checks, specification review and quality review, then persists its accepted checkpoint with the next executable phase. Dependent tasks wait. Implementation/repair proposals outside the task's approved files are rejected before writes; new registered regression tests are allowed. After all tasks, full checks and integration reviews run again. Integration repair is bounded by the union of task product paths.

Design independently verifiable tasks. A test requiring unfinished future tasks should belong to an integration task; assigning it to an earlier task creates an impossible gate. Task boundaries use exact paths, not glob patterns. Whole-file proposals remain the editing protocol; native tool execution/worktrees are not implemented by this release.

Existing projects without `executionMode` retain change-level execution. Setting `executionMode: "change"` explicitly also selects the older unit of execution, with the new evidence gates still required.

`maxAttempts` bounds execution iterations; `maxCallsPerRun` (default 30) and `maxRunMs` (default 1,800,000) bound further dispatch. Checks and agent calls retain their own timeouts. The run time budget is checked at dispatch/checkpoint boundaries, so an already running call may finish after it; this is not a hard process deadline or a monetary cap. Stop states are durable and an explicit next run starts a new budget. Token/money accounting is not normalized.

## Inherited regression obligations

`change` and replan of a completed revision store accepted checks and their file hashes in `harness-spec/obligations.json`. Active obligations execute on subsequent verification, even when the new plan omits them. Editing their frozen test files blocks approval/run. Use NEW test filenames when planning a change.

```sh
node /absolute/TeImMo/cli.mjs obligations
node /absolute/TeImMo/cli.mjs obligations retire accepted-ID "Approved reason and behavior impact"
```

Retirement is allowed only during planning, recorded with a reason, and frozen by the next approval. It is an explicit local operation, not an authenticated human identity. Agents must not retire obligations merely to make tests pass. Shared acceptance history is versionable as specs; logs, sessions and full recovery state remain local `.harness` data. Clone-to-clone execution-state import is not implemented.

## Context and environment

The source loader no longer filters to a small programming-language extension list. It includes UTF-8 text, prioritizes scoped instruction files and current-task paths, and records every considered path as included, partial or omitted in `.harness/context-manifest.json`. Managed directories, common credential paths, binary/non-UTF-8 files and oversized files are excluded with reasons. This is not an exhaustive secret detector: keep credentials out of versioned project files.

```sh
node /absolute/TeImMo/cli.mjs context-manifest src/feature.vue
node /absolute/TeImMo/cli.mjs source src/feature.vue 121 120
```

Agents can return `files: []` with `contextRequests: [{path,startLine,count}]`. The controller reads at most three ranges per request and allows four response attempts per stage. Ranges are bounded to 400 lines / 40,000 characters; UTF-8 file reads are capped at 4 MiB. Missing context must be surfaced, not treated as full knowledge. There is no AST dependency graph or semantic search yet.

Source and declared test files are hashed. Environment evidence additionally includes Node/platform/architecture, common lockfiles and optional `.harness/config.json` `evidenceInputs` paths. Add a non-secret fixture/version marker for services whose state matters. The runner cannot automatically fingerprint a live database, installed compiler or every dependency. Changes during verification block evidence; changes after acceptance make status/context stale.

## Upgrading from 0.5

1. Keep the old package and project evidence. Replace/update the local TeImMo clone; do not manually overwrite a project state file to obtain PASS.
2. Older exit-only acceptance checks are intentionally rejected. An old PASS is not silently promoted to 0.6 evidence. Reopen planning, add structured test metadata/reporters and review real assertions.
3. If a completed legacy change cannot `replan` because its checks lack evidence, preserve its entire `.harness` and specs as an archive and initialize a new project checkout/worktree, import the old specs, then plan with structured checks. There is no automatic migration of unverified historical acceptance to trusted obligations.
4. If selecting task mode, add task `files` and `checks`, ensuring independent verification. Reapprove the concrete revised contract.
5. Reinstall project skills from the updated clone. Customized skill files are preserved and require reconciliation.
6. Recheck on the actual project before using a global install. No account-global installation is part of this upgrade.

Approval receipts bind contract/test hashes and time, with `identityVerified:false`. They are useful provenance, not a security boundary against a local actor editing state. Automatic proof of human consent, assertion correctness, exhaustive business coverage and fully sandboxed execution remain outside the implemented guarantees.
