# TeImMo 0.7.1 validation — 2026-12-03

The supervised live Codex proposal-mode pilot now finishes `complete/PASS`. This resolves the earlier 0.7.0 BLOCKED outcome; its historical report is retained in [0.7 validation](VALIDATION-v0.7.md).

## Workload and outcome

The existing TeImMo multi-module codebase copy exercises persisted dashboard state, HTML rendering, HTTP service and CLI lifecycle. The revised contract explicitly requires ordinary Windows reads with bounded descriptor and parent identity validation. Atomic protection against a hostile same-account filesystem process is outside this local viewer contract.

All three tasks were accepted exactly once in the revised plan. Fifteen current and inherited checks passed; both specification and quality reviews approved the integrated result. The original acceptance test digest remained unchanged. Nine inherited obligations remain active. The contradictory assertion requiring Windows rejection without O_NOFOLLOW was explicitly retired during planning with impact rationale and retained audit records; replacement Windows/junction checks were approved before delivery.

Codex models gpt-5.6-sol and gpt-5.6-luna were switched at persisted checkpoints. Budget exhaustion and an interrupted final review resumed successfully. The recovery sequence used 31 Codex calls including planning, repeated reviews, requested context and fault recovery. This count describes this supervised run, not a normalized cost benchmark.

## Deliberate failure and repair

After a current source-bound PASS, the supervisor changed `Cache-Control: no-store` to `max-age=3600`. Direct HTTP acceptance failed. The harness recorded verification FAIL, Codex restored no-store, verification passed, and fresh specification/quality reviews completed. This fault recovery used six Codex calls, including extra requested test context and interrupted-review resumption. The original frozen acceptance files and approved test digest were unchanged. All previously accepted task checkpoints remained accepted once.

Review also found a real HTTP defect during delivery: an absolute request target with a foreign authority could be served when Host was local. Codex added origin validation and an actual HTTP regression, now included in release source.

## Controller fixes

- Approved BLOCKED plans can be reopened with archived state/specification and preserved acceptance obligations. A persisted journal recovers interrupted writes.
- An explicit planning retirement records the reason for an invalid inherited requirement. Other checks remain protected.
- Review lessons are scoped to the active plan; archived test supersession rationale remains available so obsolete findings do not cause repeated repair loops.
- Repair instructions require confirmed observable behavior instead of adding platform policy through test assertions.

The supervisor clarified the Windows contract, restored the already-tested state reader, retired the invalid obligation and improved the controller during resumed execution. This is a supervised recovery exercise, not an autonomous fixed-version benchmark. [Publishable evidence](evidence/validation-v0.7.1.json) records the outcome. Full logs and proposals remain private under the local pilot `.harness`; the detailed machine report is local at `reports/release-v071.json`.

## Daily use

Qualified for supervised personal use with Codex proposal mode on bounded Git projects whose behavior can be exercised by meaningful acceptance tests. Inspect assertions, approvals, retirements and final source-bound status. Expected recovery from a real failure and model switching now have live evidence on a multi-module workload.

Unattended operation across arbitrary projects is not established. Native Codex sandbox execution and the current Antigravity protocol remain unqualified on this executor. A second external application with database/services, remote cross-platform CI and visual browser verification remain outstanding. No global installation or public publication was performed.

## Release-source checks

The final source passed 94/94 unit/integration tests, the independent dashboard oracle passed 10/10 groups (including 100 source mutations), and a freshly installed 0.7.1 archive passed a two-task fixture delivery plus dashboard HTTP smoke test. The archive includes the recovery module, license and versioned evidence and excludes private pilot/cache/report files. The fixture package check is separate from live Codex validation.

## Reproduce

```sh
npm ci
npm test
npm run test:oracle
npm run check:release
npm run test:package
```

Portable checks use fixtures and require no provider credentials. They are separate from the live Codex evidence above.
