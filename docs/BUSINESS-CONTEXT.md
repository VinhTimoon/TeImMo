# Business context and acceptance gates

TeImMo stores structured business context in `harness-spec/domain.json`. Chat skills help maintain it; the runner checks it before approval and verifies its hash after approval. It is opt-in for compatibility: `domain init` or `domain save` enables it persistently in project state. The new-user walkthrough enables it explicitly.

## Lifecycle

1. Run `domain init`, or inspect `domain template` for the JSON shape.
2. Brainstorm actual user needs; save partial knowledge through `domain save <candidate.json>`. Empty answers remain empty and decisions remain proposed unless supported.
3. Run `domain check`. During discovery, rules need cases and applicable dimensions need review; AC/check mappings may remain empty until the plan exists.
4. After planning, map cases to actual AC/check IDs. The gate cross-checks references with `traceability.json` and `checks.json`.
5. `approve` requires no blocking gaps, then freezes the domain with the existing spec/test contract.
6. `replan` reopens the active contract. `change` archives an accepted revision, carries the domain forward and adds a blocking impact-review question.

From 0.7.4, planning calls (`discussion`, `requirements`, `design`, `tasks`, `analysis`) may return a complete version-1 record in their response's top-level `domain` property. TeImMo validates it and writes it in the same recoverable proposal batch as the stage artifacts. A direct `files` proposal for `harness-spec/domain.json` is rejected; implementation and repair cannot change the approved business record. Planning agents must preserve sourced facts and stable IDs, ask consequential unknowns, and finish case-to-check mappings before approval. Interactive `domain save` remains available when a person deliberately maintains the record outside the runner.

`context` includes the current stage/routes, sourced records, open questions, authored docs, findings and latest test evidence. `planError` reports a missing/invalid plan instead of silently declaring it valid. If the host cannot execute context, skills can read the files directly and disclose that live snapshot verification was unavailable.

## Record shape

| Field | Purpose |
|---|---|
| `purpose`, `scope.in`, `scope.out` | Product outcome and explicit scope boundaries |
| `actors`, `terms` | Roles and domain vocabulary |
| `facts` | Statements with inspected source references |
| `decisions` | Proposed or confirmed choices with sources |
| `questions` | Blocking flag, unresolved/resolved answer and its source |
| `rules` | Business invariants/conditions/outcomes linked to actors |
| `cases` | Given/When/Then, linked rule IDs, dimensions, AC IDs and check IDs |
| `dimensions` | Reviewed coverage or justified non-applicability |

Dimensions: `happy`, `error`, `boundary`, `permission`, `state`, `concurrency`, `retry`, `integration`, `data`, `performance`, `compatibility`. They are prompts for proportional analysis, not a mandate to invent features in every category. A pure function may justify no permission model; a booking system cannot dismiss simultaneous reservations without a reason.

Use stable IDs and avoid rewriting history silently. Source references are pointers to real user answers or project documents; they are not cryptographic proof of approval. The checker cannot determine whether an agent lied about a source.

## What the gate detects

Missing scope/actors/rules, unsourced statements, proposed decisions, unresolved blocking questions, unreviewed dimensions, unsupported N/A markings, rules without cases, invalid references, and missing/inconsistent case-to-AC/check links. Deleting the domain after opting in cannot bypass the gate. Changes to the frozen domain invalidate acceptance.

What it does not prove: truth of the source, semantic completeness of a rule, strength of assertions, executable test coverage of every branch, or total correctness of the product. `teimmo-coverage` reads actual assertions and differentiates mapped, assertion-backed, executed and unverified cases. Review the mapping with the domain expert; broad links to one large test command are not by themselves proof of case coverage.

## Existing projects

Domain opt-in remains compatible with earlier projects, but version 0.6 requires named structured test evidence before acceptance. Existing exit-only checks must be migrated/replanned; see EVIDENCE-v0.6.md. To enable domain after implementation has started, reopen planning deliberately and record/review the new contract. Do not add a domain behind a completed acceptance snapshot and assume the old hash still applies.

For a multi-module project, record the module/actor map and ownership in brief/design, then identify cross-module journeys and failure effects as cases. The current JSON record supports this analysis but does not construct a code dependency graph or automatically discover all business rules. One checkout has one active change.
