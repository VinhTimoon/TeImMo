# Observe a TeImMo run locally

From an initialized project's Git root, start the local dashboard with the path to your TeImMo clone:

```powershell
node /path/to/TeImMo/cli.mjs serve 0
```

Port `0` chooses a free port. The command prints a JSON line containing `url`. Open that URL in your browser; stop the server with Ctrl+C. Use a fixed available port instead if preferred. No global install is needed. `teimmo serve` is the equivalent command after an eventual installation.

The page shows the current stage, task checkpoints, selected agent/model routes, agent-call count/time, named test results and recent stage events. Filter tasks by pending/running/accepted; manual refresh and five-second refresh reread persisted state. This is a read-only viewer: approval, edits, pause, resume and agent/model switching still use the existing chat skills or CLI.

- `PASS` means the stored completed run still matches source and declared environment fingerprints.
- `STALE` means completed evidence no longer matches; use `recheck` to rerun checks and reviews.
- Busy indicates that a lock file exists. It does not certify that its owner is alive. Diagnose an interrupted run before using `recover`.
- Invalid, inaccessible or oversized persisted state produces `503` unavailable, not a successful verdict.

The server listens only on `127.0.0.1`, refuses unexpected Host/Origin values and non-GET methods, and serves only `/` and `/api/status`. It never exposes arbitrary files, raw logs, full agent responses or configuration adapters. Display fields such as project title are still project data: this is a local developer viewer, not an authenticated shared dashboard or a service to expose through a public tunnel.

Full test logs, documents and history remain in `.harness` and `harness-spec`; the static report is still available for detailed local inspection. The dashboard does not create or rewrite reports or acquire the execution lock, so it can observe a running harness.
