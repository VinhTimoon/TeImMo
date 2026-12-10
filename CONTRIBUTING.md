# Contributing to TeImMo

TeImMo is experimental. Read [current validation and limits](docs/evidence/validation-v0.7.7.json) and the [fixed benchmark methodology](docs/P0-FIXED-BENCHMARK.vi.md) before relying on it for a project.

Use Node.js 22 or 24, npm, Git and Python 3.12 for the full test suite. From a clone:

```sh
npm ci
npm test
npm run check:release
npm run test:oracle
npm run test:package
```

The default tests use deterministic adapters and need no provider login. Live provider tests use your own credentials and quota; never commit credentials, prompts, private source or raw `.harness` logs. Report the operating system, Node version, CLI version, reproducible steps and a sanitized failure when opening an issue.

Keep changes focused. Reproduce bugs with behavioral assertions, preserve approved checks and include evidence for the changed behavior. A passing command alone does not prove business coverage. Document platform limits and distinguish fixture tests from live provider results. Do not remove failing assertions to obtain PASS.

Develop improvements on `dev`. Merge into `main` through a reviewed pull request after required checks pass; do not publish npm merely because a branch is merged. For the context/business/progress improvements, run `npm run test:intelligence` and follow the [independent evaluation protocol](docs/INTELLIGENCE.vi.md). Keep hidden oracle files outside product snapshots and report raw success/failure counts, human interventions and unknown cost data honestly.

Submit a pull request describing the problem, resulting behavior and checks run. Contributions are provided under [Apache-2.0](LICENSE); retain third-party notices. See [release procedure](docs/RELEASING.md) for packaging.
