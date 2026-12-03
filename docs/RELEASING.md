# Preparing a public release

Vietnamese first-publication walkthrough: [Công bố GitHub từng bước](PUBLISHING.vi.md). End-user installation and workflow: [Hướng dẫn sử dụng đầy đủ](USER-GUIDE.vi.md).

Original TeImMo code is Apache-2.0. Bundled cc-sdd remains MIT; preserve NOTICE and upstream license files. The maintainer has authorized npm publication; publishConfig targets the public npm registry. See [npm release procedure](NPM-PUBLISHING.vi.md). Do not publish until the exact runtime archive is inspected and verified.

1. Run `npm ci`, `npm test`, `npm run check:release` and `npm run test:package` from a clean checkout.
2. Inspect `git status` and the candidate file list. Keep `.harness`, examples containing private runs, reports, caches, credentials and generated archives out of Git. The release checker is a heuristic, not proof that no secret exists.
3. Review CHANGELOG, README and versioned validation. Keep BLOCKED and unverified outcomes visible. Update package.json and package-lock.json together when changing version.
4. Set the actual repository URL in the README and repository metadata once it exists. Enable private vulnerability reporting and confirm the CI matrix on the remote repository.
5. Publish source only after inspecting the final diff. Run `npm pack --ignore-scripts` for a local installable artifact and inspect its file list. Do not attach local run logs.

`npm run test:package` packs the current source, installs it into a new local cache prefix, runs the two-task fixture delivery and queries the packaged dashboard. It does not install globally or invoke a real model. Temporary fixtures may be removed after the run.

Release scope: supervised beta. Codex native repair passed the measured 0.7.7 workload with an explicit CLI/backend; both skill registries and Antigravity Hydrogen read-only skill invocation passed. Antigravity native execution, rendered menu interaction and remote cross-platform CI remain unqualified. See [current validation](VALIDATION-v0.7.7.md) and [roadmap](ROADMAP-STATUS-v0.7.md).
