# Integration decisions

Checked 2026-12-03. This document records implementation provenance so users can distinguish bundled code from independently implemented patterns.

Distribution update (2026-12-04): npm ships core only, with no production dependencies. cc-sdd and legacy.mjs are excluded; cc-sdd remains a source-only devDependency. The earlier bundled integration descriptions below are historical provenance.

| Source | Mechanism used | Implementation | Verification |
|---|---|---|---|
| cc-sdd 3.1.0 | Native workflow skills for supported hosts | Bundled npm dependency, legacy.mjs init | Previous eight-profile installation tests; compatibility remains host-dependent |
| OpenSpec | Accepted behavior plus a separately proposed change | cli.mjs importSpec and archive/change | Markdown import, archive and baseline tests |
| GitHub Spec Kit | Compare requirements, design and tasks before implementation | analysis stage and artifacts.mjs analyze | Missing coverage, invalid task references and dependency-cycle rejection |
| Superpowers | Fresh verification and review of specification and code quality | verify, review-spec, review-quality | Actual test logs; negative reviews feed repairs; independent invocation routing |
| GSD-Pi | Durable state, new session per unit, recovery and progress checks | persisted phase, pause, recover, transaction journal, bounded loop | Resume, no-progress, budget and recovery fixtures |

Sources

- https://github.com/gotalab/cc-sdd
- https://github.com/Fission-AI/OpenSpec/blob/main/docs/concepts.md
- https://github.com/github/spec-kit/blob/main/templates/commands/analyze.md
- https://github.com/obra/superpowers/tree/main/skills/verification-before-completion
- https://github.com/obra/superpowers/tree/main/skills/requesting-code-review
- https://github.com/open-gsd/gsd-pi/blob/main/src/resources/extensions/gsd/auto.ts

The new orchestration source was written for this project. Runtime integration consists of cc-sdd and provider CLI processes. Other repositories above supply design mechanisms and interoperable Markdown context. Their complete runtimes and skill libraries have not been embedded.

## Optimization choices

Full specifications, the latest relevant check logs and bounded source context are transferred between hosts. Each stage receives only its allowed output contract. The runner uses stdin for Codex to avoid command-line size limits on Windows. Reviewing uses a fresh invocation with source and evidence rather than the implementer's conversation.

Deterministic validation finds missing AC mappings and dependency cycles before a model begins implementation. Unchanged completed source can reuse evidence. Agent-generated output is validated before application and write batches have a recovery journal.

Each planning stage is persisted, allowing a later model to continue without regenerating earlier accepted artifacts. Stage-specific routes permit different agents for design, implementation and review. These are engineering choices whose effectiveness should be measured on user projects. No claim of superiority over the reference frameworks has been benchmarked.

## Public evaluation still needed

Measure acceptance success on fixed tasks, review time, regressions, total agent time, model spend and recovery after interruption. Compare against the same provider operating directly and against the original frameworks. Record model version and use identical hidden acceptance cases. Repository stars and a successful small demo do not establish general reliability.


## TeImMo v0.5 additions

The teimmo-* chat skills, structured domain record and business-case gates are implemented in skillpack.mjs and domain.mjs. They share the existing runner state and acceptance hash. These are original integration mechanisms, not native execution of the other frameworks. See BUSINESS-CONTEXT.md and VALIDATION-v0.5.md for scope and evidence.

## TeImMo v0.6 source-informed improvements

The following specific upstream files were inspected while implementing this release. The identifiers below are Git file blob SHAs, not release or commit pins. No upstream source was copied into the new modules; these are independently implemented mechanisms. cc-sdd remains the only bundled upstream workflow dependency.

| Source inspected | Blob SHA | Design applied |
|---|---|---|
| [OpenSpec archive.ts](https://github.com/Fission-AI/OpenSpec/blob/main/src/core/archive.ts) | `54cc11f0ece7be82ceeebeb9b2d32f341f81d31f` | Preserve previously accepted obligations and require explicit retirement; TeImMo uses an executable-check registry, not OpenSpec's delta parser |
| [Pi resource-loader.ts](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/src/core/resource-loader.ts) | `632ceeee11404b66c4b276ffefeac6de8b889daf` | Separate context loading/diagnostics from execution; report omitted resources and scope |
| [cc-sdd skill reference](https://github.com/gotalab/cc-sdd/blob/main/docs/guides/skill-reference.md) | `46081cefc3390db7c70dae3dd8b687fdb8f6f73b` | One controller per task state, task-local boundaries/reviews and bounded remediation; sequential execution here, no subagent runtime imported |
| [Superpowers verification protocol](https://github.com/obra/superpowers/blob/main/skills/verification-before-completion/SKILL.md) | `7d45333cc4a49c57a80df6c1fe2fa777a207afbc` | Fresh results before completion claims; structured check evidence plus integration review |

`evidence.mjs`, `obligations.mjs`, `context.mjs` and the task executor are TeImMo implementations. They do not imply upstream compatibility, an SDK embedding, or superiority over the original projects. The remaining roadmap includes authenticated approval, semantic test evaluation, native execution, richer context retrieval and independently evaluated product benchmarks.
