# TeImMo 0.7.7 — skill menus and native workspace

Date: 2026-12-04 (Asia/Saigon). Local, unpublished, no global install. This report separates actual registry results, live model invocation, native execution and untested GUI rendering.

| Check | Observed result |
|---|---|
| Controller regression suite | 121/121 PASS, no skipped tests |
| Codex desktop app-server skill registry | All eight TeImMo project skills enabled, repository scope, correct paths and interface metadata |
| Antigravity ACP slash-command registry | All eight TeImMo project commands advertised |
| Codex `$teimmo-resume` before fix | Context worked; status hit EPERM creating lock; file-reading fallback completed |
| Codex `$teimmo-resume` after fix | Context and status commands worked in a read-only sandbox, no fallback or operator rescue |
| Antigravity `/teimmo-resume`, Hydrogen Low | SUCCESS; used file-reading fallback because the probe deliberately denied terminal tools; disclosed no fresh runtime verification |
| Codex native edit/test probe | PASS: independent snapshot changed only app.mjs, original unchanged before transactional apply, controller test passed |
| Native multi-module repair | complete/PASS; five calls: two native repairs and three reviews; eight checks / 22 named tests passed |
| Independent product oracle | 15/15 PASS on repaired copy; original baseline also rechecked 15/15 |
| Desktop/IDE rendered menu and manual click | Not visually tested; registry success is not a GUI interaction test |
| Antigravity native terminal workspace | Not qualified or implemented by the delivery adapter; proposal mode remains available |

The native Codex probe used desktop-bundled CLI 0.173.0-alpha.4.1, explicit `elevated` sandbox, model gpt-5.6-sol, and Node v24.18.0. PATH selected a different CLI (0.146.0), so executable selection is material. No sandbox bypass flags were used. Current Windows reports build 22621 / 22H2. This is below Antigravity's documented terminal sandbox requirement; its sandbox flag alone cannot establish isolation. See [official sandbox requirements](https://antigravity.google/docs/sandbox/) and [project skill discovery](https://antigravity.google/docs/skills).

The multi-module workload copies the accepted 0.7.6 room-booking HTTP API (six source modules, persistence, five frozen checks and two existing regression checks). It injects Moon/Eclipse in place of Moon/Sun and runs `recheck` through the real Codex native adapter, controller verification and separate reviews. Original 0.7.6 product source, specifications and tests remain unchanged; its oracle was revalidated separately. No product/test/spec files are manually repaired. One additional storage failure-path finding is from live review, not the injected fault. Test counts and calls for this workload are distinct from the earlier 42-call idea-to-acceptance benchmark.

All 18 original spec/test files match byte-for-byte; the agent added one regression. Both faults were repaired, both final reviews approved, and final findings are empty. The injected validation-module change was restored byte-for-byte. Independent HTTP/subprocess oracle checks passed 15/15 on the repaired copy and on the original baseline; their output files are separate. The native run required zero operator rescue actions after deliberate fault injection and starting recheck: no manual product/spec/test patches, provider retries, budget increases or checkpoint resumes. This is one five-call recovery workload, not an endurance rate or a like-for-like improvement over the earlier greenfield run.

The status fix removes lock acquisition, journal recovery and report writes from inspection. Freshness checking and active-lock visibility remain. A regression denies filesystem writes in a child process and tests status both with and without an active lock. To regenerate reports or rerun verification use the authorized lifecycle commands; status no longer refreshes report files.

Interventions: the Codex skill before fix required no human rescue, but needed an automatic fallback; after fix that fallback was eliminated. The Antigravity probe initially used an invalid model ID (no model turn), then one Carbon call was stopped following the user's Hydrogen-only preference. The completed Antigravity skill test used `gemini-4-hydrogen-low`; no further Antigravity calls were needed. These setup actions are reported separately, not hidden in a zero-intervention success statistic. No quota or cost total is inferred from account tier.

Readiness: suitable for supervised personal use with project skills and proposal mode; Codex native mode is opt-in and qualified only for the tested executable/backend/workloads. Antigravity native terminal execution and visual desktop/IDE menu interaction remain open gates. This is not a fresh greenfield, PostgreSQL, failover or endurance qualification of 0.7.7. The previous versioned evidence remains separate.

Local raw evidence lives in ignored reports: host-menu-codex.json, host-menu-antigravity.json, skill-live-codex-before-status-fix.txt, skill-live-codex.txt, skill-live-antigravity.log, native-live-elevated.json, native-multimodule.json, unit-077.log and package-077.log. Do not publish raw account/global skill inventories or call logs. The portable summary is [validation-v0.7.7.json](evidence/validation-v0.7.7.json).
