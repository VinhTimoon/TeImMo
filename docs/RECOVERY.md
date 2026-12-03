# Recovering a blocked approved plan

## Interrupted proposal writes (0.7.4)

Proposal batches record both the previous content and the hash of the proposed content before replacing files. Recovery first checks every file in the interrupted batch. It rolls back only when all current bytes match either the previous or proposed version. If a person or another tool changed a file after the interruption, recovery stops with `Recovery conflict` and preserves the entire journal and all files for review; it does not partially roll back the batch.

Older journals without proposed hashes cannot establish ownership of unexpected current bytes. These also stop for manual review. Back up the affected files and journal before reconciling them; do not delete the journal simply to bypass the conflict. A crash after approval persistence resumes through the normal verification and review gates rather than immediately marking the project accepted.

## Reopening a plan

From 0.7.6, new projects set `repairTestTimeouts: true`. A check killed by its configured timeout becomes FAIL evidence for a bounded repair attempt; a later real passing run and both reviews are still required. Existing projects without this option retain the earlier BLOCKED policy. Enable it deliberately in `.harness/config.json` when upgrading. Spawn errors, output errors, source races and unavailable process-tree termination remain BLOCKED rather than being treated as ordinary product defects. Repair context includes the timeout, exit status and execution duration.

Timeout repair cannot make an intrinsically broken frozen test correct. If a test still fails or hangs with a correct product, inspect its cleanup and contract, then use the explicit replan/obligation lifecycle below. Keep the old assertion and reason for replacement in the audit; never delete frozen files to force acceptance.

First inspect `status`, the failing check output and the review finding. Authentication, command timeouts and unavailable tools need diagnosis; they are not successful verification. A normal product defect belongs in the repair loop. Do not change tests merely to obtain PASS.

If an added regression contradicts confirmed requirements, use the planning lifecycle:

1. Run `replan`. For any approved revision, including BLOCKED, this archives the previous state, specification and frozen check files under `.harness/replans`. Original checks and active regressions become inherited obligations. A journal makes the transition recoverable after an interrupted write.
2. Inspect `obligations`. Identify the invalid requirement by its check definition, not by guessing an ID. Use `obligations retire <id> <impact reason>` only for the specific invalid obligation. The retired record, reason and original assertion remain in the audit; other obligations continue to execute.
3. Clarify the requirement and add observable replacement coverage. Run `adopt-plan`, then `run` for plan analysis. Review the revised contract and use `approve` before delivery.
4. Resume with `run`. Approval, checks, specification review and quality review must all complete. Inspect the current source-bound acceptance result.

CLI approvals and retirement records identify explicit local actions; they do not authenticate a human. An agent must not invent a new platform restriction or business policy in a regression assertion. If the contract needs a decision, record the conflict and reopen planning.

Passing tests alone does not establish that a retired assertion was wrong. The impact reason, replacement assertions and revised requirements need review. Keep `.harness` private because archives contain project context and source.
