# Nghiên cứu, đối chiếu và bằng chứng TeImMo

Tệp này tập trung nội dung nghiên cứu từng nằm trong README: cơ chế thiết kế, lịch sử cải tiến, pilot và so sánh. README chính chỉ hướng dẫn sử dụng. Đây là hồ sơ theo phiên bản; kết quả của một workload không chứng minh mọi dự án hoặc mọi agent đều đạt.

## Bản hiện hành và cách đọc

- [Đo lại planning gọn ngày 10/12/2026](BENCHMARK-SMALL-PLANNING-20261210.vi.md): thêm 12 lượt cùng bài/model/ngân sách, có native mới làm đối chứng. Candidate qua planning 6/6, oracle tăng 15/60 → 54/60, nhưng nghiệm thu vẫn 0/6; native 6/6. Thời gian mỗi lần thử giảm 24,74% so với TeImMo cũ, gồm thất bại. Test sinh ra, metadata file đóng băng và review lại là các điểm nghẽn mới; chưa chứng minh tiết kiệm hay vượt native.

- [Pilot model thật ngày 10/12/2026](BENCHMARK-PILOT-20261210.vi.md): 12 lượt với cùng gpt-5.6-sol/low và ngân sách năm phút. Codex gốc đạt 6/6; TeImMo deep đạt 0/6, cả sáu dừng tại planning trước implementation. Chưa ghi nhận cải thiện; ưu tiên giảm overhead cho công việc brownfield có yêu cầu rõ. Báo cáo giữ dữ liệu âm, chi phí quy đổi thiếu usage ở call bị cắt, và tách riêng hiệu chuẩn/tạm dừng.

- Bản npm 0.7.8 cung cấp setup một lệnh; gói chỉ có 20 file core và không có production dependency. Test, research và legacy chỉ nằm ở source GitHub.
- Bản 0.7.8 đạt 129/129 regression local; [CI 6/6 job](https://github.com/VinhTimoon/TeImMo/actions/runs/47267660871) trên Windows/macOS/Linux × Node 22/24. Các job Unix có test đặc thù nền tảng bị skip; đây là kiểm chứng controller/package bằng fixture, không phải live agent trên mọi OS.
- Lệnh `npx --yes teimmo@latest setup` đã được kiểm thử từ registry: tự tạo Git khi cần, cài 8 skill, bật business record, chạy lại giữ checkpoint và bridge đọc được context. Setup không gọi model, không tự duyệt kế hoạch.
- [Đối chiếu 11 SDD và 7 harness](TEIMMO-COMPARISON.vi.md) là nghiên cứu trên TeImMo 0.5, giữ nguyên mốc lịch sử và kết quả âm. Chưa có benchmark công bằng chứng minh TeImMo hơn mọi bộ đó.
- [Nguồn và quyết định tích hợp](INTEGRATIONS.md) phân biệt cơ chế tự triển khai và phụ thuộc upstream. cc-sdd nay chỉ là devDependency cho legacy source; không bundle trong npm core.
- [Roadmap](ROADMAP-STATUS-v0.7.md) ghi các hạng mục đã làm và còn thiếu; các validation gắn phiên bản ghi phạm vi thật.

## Hồ sơ nghiên cứu được chuyển từ README

Các mục bên dưới giữ mô tả theo mốc 0.6–0.7.7 và liên kết đến báo cáo gốc. Không xem các hướng dẫn khởi tạo cũ trong hồ sơ này là quick start hiện hành; dùng `setup` theo README và hướng dẫn người dùng.

## What is different from a prompt collection?

- Eight discoverable skills have specific entry conditions, outputs and handoffs.
- A durable business record distinguishes facts, proposed/confirmed decisions, unresolved questions, rules and Given/When/Then cases.
- Deterministic gates check rule → case → acceptance criterion → executable check links and require a reason for non-applicable dimensions.
- Approval freezes the spec, business record and original tests. The runner executes checks, sends failure evidence to repairs and requests separate specification and quality reviews.
- Checkpoints, routing, logs and an HTML report make agent/model changes and stale evidence visible.

These mechanisms reduce omissions; they do not guarantee exhaustive business coverage or replace a human reading the assertions and reviewing the code.

## Greenfield planning and recovery in 0.7.6

Start from `new "your idea"`, enable `domain init`, install skills and `run`; answer consequential questions before approving a plan. Planning agents maintain the validated business record and choose concrete technical interfaces before implementation exists. Technical plan contradictions can return to design/tasks within a bounded budget; unanswered business questions require a decision.

| Stage | Reviewable output |
|---|---|
| Discussion | Brief, sourced facts, decisions and open questions |
| Requirements/design | Measurable AC IDs, scope and concrete interfaces |
| Tasks/analysis | Executable named tests, frozen dependencies, task boundaries and traceability |
| Approval | Explicit local receipt freezing the contract and declared test files |
| Implementation/repair | Proposed product files, actual failing/passing checks and bounded retries |
| Reviews/acceptance | Specification and quality findings, source-bound evidence and final verdict |

Malformed model JSON is retried without applying it; provider failures still stop. Deterministic business mapping gaps return to analysis before approval. New projects allow 900 seconds per provider call and enable bounded repair of test timeouts; execution/termination errors still block. Test-path literals referenced by runners/helpers must be included in the frozen file list. Review dynamic test dependencies manually. [Crash recovery](https://github.com/VinhTimoon/TeImMo/blob/main/docs/RECOVERY.md) preserves post-crash user edits instead of silently overwriting them.

## Version 0.6 upgrade

New projects execute bounded tasks with exact file boundaries, named test evidence and durable task checkpoints. Accepted executable checks carry forward across changes. Context reports included/partial/omitted files and supports additional source ranges; UTF-8 source is no longer limited to a short list of language extensions.

Read [evidence formats, task contracts and migration](https://github.com/VinhTimoon/TeImMo/blob/main/docs/EVIDENCE-v0.6.md) before upgrading a 0.5 project. Exit-only checks are deliberately rejected rather than silently treated as behavior verification. A named passing test still needs assertion review; reporter output can be wrong or fabricated. Approval receipts do not authenticate a human.

## Automatic HA and ten-minute soak pilot

The local 0.7.2 controller now reports RUNNING before long verification. A supervised Patroni3/etcd3 pilot exercised automatic elections, primary/DCS network partitions, and an independent ten-minute write load. Codex implemented REST-authoritative migration selection and client I/O deadlines; Antigravity analyzed/reviewed them. See [measured HA outcomes and limits](https://github.com/VinhTimoon/TeImMo/blob/main/docs/AUTOMATIC-HA-PILOT.vi.md). These are project-level pilot changes, not a production HA manager embedded in TeImMo.

## Live-write, failover and PITR pilot

The isolated resilience extension exercised active writers during migration, fenced manual promotion with interrupted-migration retry, and physical backup/WAL PITR on both sides of a schema migration. Codex implemented the runner and Antigravity reviewed it. See [measured results, interruptions and limits](https://github.com/VinhTimoon/TeImMo/blob/main/docs/POSTGRES-RESILIENCE-PILOT.vi.md). This is supervised development evidence, not automatic production HA qualification.

## PostgreSQL scale and restore pilot

The scale extension exercised one million rows, eight concurrent migration processes, logical backup/restore and connection-loss rollback. Codex fixed a reproduced migration race; Antigravity reviewed it. See [scale results and limits](https://github.com/VinhTimoon/TeImMo/blob/main/docs/POSTGRES-SCALE-PILOT.vi.md). This does not qualify unattended production migrations.

## PostgreSQL and migration pilot

A supervised isolated PostgreSQL16.4/Alembic workload completed upgrade/downgrade, transactional failure rollback, API publication and concurrency checks with Codex implementation and Antigravity reviews. A controlled authorization failure was repaired with approved tests unchanged. See [PostgreSQL pilot and daily-use limits](https://github.com/VinhTimoon/TeImMo/blob/main/docs/POSTGRES-MIGRATION-PILOT.vi.md).

## External SQLite pilot

A supervised Flaskr pilot from the official Flask repository completed with Codex implementation, Antigravity repair/reviews and real file-backed SQLite tests. The pilot exposed and fixed unittest-discovery regression derivation. See [external pilot findings and limits](https://github.com/VinhTimoon/TeImMo/blob/main/docs/EXTERNAL-SQLITE-PILOT.vi.md). This adds reference-application evidence; it does not qualify arbitrary database workloads.

## Version 0.7.1 recovery fix

Approved plans can be reopened from BLOCKED with archived evidence, inherited acceptance obligations and crash recovery. See [recovery procedure](https://github.com/VinhTimoon/TeImMo/blob/main/docs/RECOVERY.md). A contradictory additive regression requires an explicit planning decision and replacement coverage; original checks stay protected.

## Version 0.7 upgrade

- A [read-only local dashboard](https://github.com/VinhTimoon/TeImMo/blob/main/docs/DASHBOARD.md) exposes live persisted stages, task filters, evidence, stale status and agent/model routes without acquiring the execution lock.
- `adopt-plan` validates a plan authored in chat, then requires agent analysis and explicit approval. Test helpers and dependency source are prioritized in task context.
- Additive regression checks support acceptance entrypoints with shared frozen helper files.
- [Experimental Codex workspace mode](https://github.com/VinhTimoon/TeImMo/blob/main/docs/CODEX-WORKSPACE.md) collects actual changes from independent source snapshots. The desktop-bundled CLI with an explicit elevated sandbox passed a local edit/test probe; qualification is specific to that executable/backend. Proposal mode remains the default. No sandbox bypass is used.

Automatic semantic spec merging, authenticated approval UI, parallel writers and normalized model-cost accounting remain unimplemented. The [first public CI](https://github.com/VinhTimoon/TeImMo/actions/runs/47167594102) passed all six Windows/macOS/Linux × Node 22/24 jobs after fixing path aliases, with 123 test cases (two platform-specific cases skipped on Unix). This is fixture/package qualification, not proof of live native agent support on every OS.

## Comparative assessment

See [the detailed Vietnamese comparison](https://github.com/VinhTimoon/TeImMo/blob/main/docs/TEIMMO-COMPARISON.vi.md) of TeImMo 0.5 with 11 SDD entries and 7 harness entries (16 unique repositories). It separates upstream documentation from local evidence, documents a synthetic false-acceptance probe, and proposes prioritized improvements and a fair benchmark. TeImMo has not demonstrated superiority over those projects.
