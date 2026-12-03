# Codex workspace execution (0.7)

This opt-in mode lets Codex read, edit and test inside a separate source snapshot. Other agents and planning/review stages continue using the proposal protocol. This is an independent temporary Git repository, **not a linked Git worktree** and not a container.

**Qualification: experimental and host-specific.** On 2026-12-04, the desktop-bundled Codex 0.173.0-alpha.4.1 with the explicitly configured `elevated` backend completed an actual edit/test probe. Older probes failed with MXC unavailable or file-write errors. Unit tests validate snapshot/diff guards; neither those tests nor this live probe establish support on every host. See the [skill/native validation report](VALIDATION-v0.7.7.md) for the multi-module loop outcome.

After `teimmo new`, edit the project's `.harness/config.json`, retaining its other settings:

```json
{
  "codexMode": "workspace",
  "executionMode": "tasks",
  "codexWindowsSandbox": "elevated"
}
```

Each task must declare exact product `files` and executable `checks`. Normal `run`, `approve`, `pause`, `switch`, `route` and `recheck` commands still apply. Use `codexMode: "proposal"` to restore the previous behavior.

On Windows also set `codexWindowsSandbox` to a backend actually supported and provisioned by your installed CLI (`elevated`, `unelevated`, or `mxc`). The example assumes you have qualified `elevated`; it does not provision the backend. The harness refuses an unspecified Windows backend because ignoring user config can otherwise silently leave native sessions read-only. Do not copy a backend choice between CLI versions without checking their support. Use `executables.codex` to select an explicit executable; this does not replace PATH or install anything globally. In the local pilot, PATH selected 0.146.0 while the desktop bundled 0.173.0-alpha.4.1. Selecting the explicit desktop executable and provisioned elevated backend succeeded in the new isolated probe.

Antigravity currently uses the proposal adapter for delivery loops; this implementation does not offer native Antigravity workspace execution. Its project slash-skill registry and read-only skill invocation are separate capabilities. Antigravity's documented Windows terminal sandbox requires Windows 11 24H2 with the August 2026 update; `--sandbox` can have no effect on unsupported systems. Do not treat that flag or snapshot/diff guards as proof of OS isolation. See [Antigravity sandbox documentation](https://antigravity.google/docs/sandbox/).

For provider behavior see [official non-interactive mode](https://learn.chatgpt.com/docs/non-interactive-mode) and [Windows sandbox documentation](https://learn.chatgpt.com/docs/windows/windows-sandbox). The CLI installed on a machine may predate those current pages.

1. Approved source, specs and frozen acceptance files are copied into `.harness/native/<call-id>/workspace`.
2. Codex runs there with `--sandbox workspace-write --ephemeral --ignore-user-config`. Authentication still belongs to the installed Codex CLI. The harness does not disable the sandbox or copy credentials.
3. Actual file changes are collected; the final agent message is not trusted as the diff. Frozen files, unexpected visible files, deletion, binary output, symlinks and file-mode changes are rejected. The original project's source snapshot must still match before applying anything.
4. The controller applies accepted text changes transactionally and runs the frozen tests again in the original project. Native-session test output alone never grants acceptance.

Snapshots omit `.harness`, `.git`, `.cache`, `node_modules`, `.codex`, `.aws`, `.ssh`, `.env` files and common private-key/certificate files. This is an explicit exclusion list, not a general secret scanner. Only Git-visible source and explicitly required acceptance files are copied; dependency installations and ignored application data are not copied. Native mode currently suits projects whose tests can run with tools already installed. It does not reproduce arbitrary build environments.

Generated ignored files are discarded; existing snapshot files and allowed output paths are inspected even when ignored. Workers and call logs are retained for diagnosis and consume disk space. Source-isolation checks are not a replacement for the provider's OS sandbox. Use trusted project instructions and inspect proposals.

Per-call `.workspace.json` records copied paths and accepted changes. `status` exposes `lastNative`. The full protocol and controller check logs remain under `.harness/calls` and `.harness/logs`.

## Bring a complete plan from a chat

For plans already authored with the chat skills, write the required `harness-spec` documents, traceability and executable acceptance tests, then run:

```sh
teimmo adopt-plan
teimmo run
teimmo approve
teimmo run
```

`adopt-plan` validates the existing plan and moves to agent analysis. It does **not** skip analysis or grant approval. Reopen planning with `replan` before replacing an already approved contract. The explicit CLI approval receipt records hashes and time; it does not authenticate the identity of a human.

## Context and checkpoint behavior

Task context prioritizes approved product files, acceptance files/helpers and direct dependency outputs. Focused files may use up to 60,000 characters each within the shared context budget; other files retain the smaller chunk limit. The manifest still marks anything omitted or partial. Approved new paths are identified as not yet created, so an agent can implement them without repeatedly requesting nonexistent source.

Additional requested ranges are saved with the stage, task and source fingerprint. A budget stop or model switch can reuse those ranges if source is unchanged. Changed source invalidates the saved ranges. This is a bounded text-context mechanism, not a semantic dependency graph.

Regression additions can derive a new command from a base check that has one test entrypoint in argv and several frozen helper files. Only that entrypoint is replaced; the helpers remain in the frozen regression contract.

If a later review proves a registered regression test is vacuous, keep that frozen file for audit and add a meaningful replacement test. Once the replacement passes on unchanged source, run `teimmo regressions supersede <old-id> <replacement-id> <specific reason>`. TeImMo records the original/replacement check digests, source hash, time, mechanism and unverified identity, then reopens specification review. Both checks still execute in the current run; the superseded result no longer counts as behavioral coverage. New revisions inherit the replacement and omit the superseded check, while the archived state retains it. The replacement must cover every original AC. This action cannot certify that the new test's assertions are good, so the reviewer must inspect them. A source change triggers normal re-verification.
