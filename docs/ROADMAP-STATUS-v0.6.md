# Improvement status after the comparative review

Date: 2026-12-03. This tracks the fifteen proposed improvements in TEIMMO-COMPARISON.vi.md. A subset is implemented in 0.6; no claim is made that the full roadmap or all acceptance criteria are complete.

| ID | Status | Implemented and remaining |
|---|---|---|
| E01 named evidence | Partial | Node flat TAP and generic JSON records; case/AC/test binding; missing/skipped/empty results blocked; Python unittest adapter tested. Assertion quality, forged reporter resistance, systematic independent/mutation evaluation remain |
| E02 regression obligations | Core implemented | Active frozen checks survive changes and completed replans; three revisions tested; explicit planning-only retirement. Semantic requirement delta and automatic conflict analysis remain |
| E03 context | Partial | Text extensions unrestricted, manifest, current-task focus, nested instructions, bounded source requests. AST/symbol dependencies, retrieval quality evaluation and large-repo benchmarks remain |
| E04 approval provenance | Partial | Timestamped contract/test-hash receipt and explicit retirement record. Identity is explicitly unverified; no authenticated human approval control plane |
| E05 recovery/freshness | Partial | Existing write/change rollback tests retained; next task checkpoint fixed; declared environment input freshness added; provider failure classification added. Exhaustive process-kill fault injection, live DB/toolchain isolation and atomic task evidence transactions remain |
| E06 sequential task executor | Core implemented | Task dependency, exact-file boundaries, scoped checks and reviews; durable acceptance; full integration checks/reviews; budget stop/model switch/resume tests. Broader multi-module workloads remain |
| E07 native adapters | Pending | Existing CLI proposal adapters retained. They are not native tool sessions in isolated worktrees. No claim of equivalent capabilities across all providers |
| E08 semantic spec lifecycle | Partial | Accepted executable obligations persist in versionable specs; Markdown import retained. No semantic delta merge/round-trip, full clone-state resume or conflict adapter |
| E09 skill behavior eval | Partial | Eight skill references updated and format validated; prior live probes remain historical. No full behavior suite for all eight skills across both hosts |
| E10 budget/diagnosis | Partial | Per-run calls/time and iteration limits, no-progress, per-call timeout, auth/quota/network/environment classification. Token/money normalization and adaptive retry selection remain |
| E11 quick/standard/deep | Pending | Task versus change execution is not a risk-based workflow profile system |
| E12 release/migration | Partial | README, migration guide, local archive/install smoke and package workflow test. CI matrix added but not run remotely; cross-OS qualification, automatic legacy migration, signed releases and global upgrade/uninstall pilots remain |
| E13 interactive dashboard | Pending | Existing static HTML now shows task checkpoints and evidence levels; no approval/edit/live interactive UI |
| E14 parallel/multi-repo | Pending | One checkout/active change; no parallel writers/worktree scheduling or cross-repo revision graph |
| E15 PR/CI/deployment | Pending | Package CI configuration is not automated product delivery; no runtime PR/review/deploy lifecycle |

Next work should exercise the implemented controls on a real multi-module feature before adding multiple writers or a dashboard. Keep native Codex and Antigravity as the main compatibility targets. Run a fair native-agent/framework baseline benchmark before claiming improved acceptance rates, cost or speed.

Antigravity 0.6 live qualification is still required. The current invocation could not authenticate in the execution environment and the user selected Codex-first validation. Earlier 0.4/0.5 Antigravity successes are not evidence that the modified 0.6 protocol has passed on that host.
