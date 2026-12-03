# TeImMo v0.5 so với 11 bộ SDD và 7 harness

Ngày đối chiếu: 03/12/2026. Đối tượng: mã nguồn TeImMo 0.5.0 tại `D:\Tools\harness` và tài liệu chính chủ của các dự án được liệt kê trước đây.

## 1. Kết luận cần nói rõ

**TeImMo chưa hơn toàn bộ các bộ này. Chưa có benchmark đối đầu để chứng minh hơn bất kỳ bộ nào về hiệu quả tổng thể.** Một số khả năng hiện tại còn hẹp hơn đáng kể, nhất là thực thi từng task, quản lý context lớn, cách dùng công cụ của agent, worktree, quan sát tương tác và vòng đời thay đổi qua nhiều phiên bản.

TeImMo có giá trị thực tế ở một cấu hình cụ thể: người dùng cá nhân trên Windows, chủ yếu dùng Codex và Antigravity, muốn lưu nghiệp vụ, kiểm tra liên kết yêu cầu–test, giữ bằng chứng thực thi và chuyển agent giữa các chặng. Đây là **một lợi thế phù hợp với nhu cầu**, chưa phải bằng chứng chất lượng vượt trội.

Đánh giá phù hợp hiện tại: **bản thử nghiệm có giám sát cho thay đổi nhỏ và kiểm thử được độc lập**. Chưa đủ cơ sở quảng bá là harness dùng mọi ngôn ngữ, mọi agent, bao quát mọi nghiệp vụ, hoặc tự nghiệm thu sản phẩm lớn đáng tin cậy.

Phát hiện quan trọng trong lần đánh giá này: một phép thử đối kháng đã khiến TeImMo báo PASS dù sản phẩm sai. Test chỉ thoát với mã 0, không có assertion; reviewer giả lập luôn đồng ý. Cổng nghiệp vụ vẫn hợp lệ về cấu trúc. Điều này không đo tỷ lệ lỗi của mô hình thật; nó xác nhận một giới hạn của cơ chế nghiệm thu hiện tại.

## 2. Cách đọc bằng chứng

| Ký hiệu | Ý nghĩa | Có thể kết luận gì |
|---|---|---|
| CODE | Đã đọc mã nguồn TeImMo trong lần đánh giá này | Cơ chế đang được triển khai, cùng giới hạn nhìn thấy trong mã |
| PROBE | Đã chạy phép thử có kiểm soát trong lần này | Kết quả đúng với fixture đã chạy, không suy rộng thành tỷ lệ thành công trên sản phẩm |
| LOCAL-LOG | Đọc lại báo cáo và bằng chứng kiểm thử đã lưu của TeImMo | Kết quả lịch sử có phạm vi xác định; không phải vừa chạy lại toàn bộ |
| DOC | Tài liệu chính chủ upstream được truy cập trong lần này | Dự án công bố/thiết kế khả năng đó; chưa xác nhận chất lượng thực tế trên máy người dùng |
| PROPOSED | Kiến trúc, backlog hoặc benchmark đề xuất | Chưa có trong TeImMo hiện tại |

Không dùng số sao GitHub làm điểm chất lượng. Không lấy số tính năng, số skill hoặc số test của harness làm tỷ lệ đúng của sản phẩm. Không xem việc không thấy một tính năng trong README là bằng chứng nó hoàn toàn không tồn tại.

Nguồn upstream được lưu bằng URL và Git blob SHA trong `teimmo-comparison-sources.json`. Blob SHA nhận diện nội dung file đã đọc, **không phải commit SHA hay một release được benchmark**. Một số nguồn đang ở nhánh phát triển, beta hoặc release candidate; cần pin phiên bản khi triển khai thật.

## 3. Trước hết phải so đúng loại công cụ

Danh sách cũ có 18 mục theo nhóm, nhưng chỉ **16 repository khác nhau**: cc-sdd và GSD-Pi xuất hiện ở cả hai nhóm.

| Loại | Ví dụ trong danh sách | Trọng tâm |
|---|---|---|
| Phương pháp, tài liệu và skill SDD | Spec Kit, OpenSpec, BMAD, Agent OS, Superpowers | Làm rõ ý định, thiết kế, chia việc, hướng dẫn agent |
| Quy trình SDD kèm điều phối | cc-sdd, Spec Kitty, GSD-Pi, MoAI | Chạy các đơn vị công việc và quản lý trạng thái |
| Runtime/SDK của coding agent | Pi SDK, OpenCode, OpenHands SDK | Session, model, tool, event, thực thi agent |
| Bàn điều khiển và điều phối nhiều worker | Vibe Kanban, Agent Orchestrator | Workspace, task, agent, diff, PR, tương tác người dùng |
| TeImMo hiện tại | CLI ngoài agent + bộ chat skills | Hợp đồng nghiệm thu, trạng thái, gọi CLI, kiểm tra, sửa và báo cáo |

Các nhóm giao nhau. Ví dụ BMAD có module loop riêng; OpenCode có SDK và giao diện; Spec Workflow MCP có giao diện phê duyệt. Không thể kết luận “TeImMo hơn Pi” chỉ vì TeImMo có tài liệu yêu cầu, hoặc “Pi hơn TeImMo” chỉ vì Pi có event stream. Hai thứ có thể bổ sung cho nhau.

Đặc biệt, **model Gemini ≠ Gemini CLI ≠ Antigravity**. Cùng sử dụng model không có nghĩa dùng cùng công cụ, session, quyền hoặc định dạng kết quả. Tương tự, gọi model GPT qua SDK không đồng nghĩa đã tích hợp trải nghiệm Codex của người dùng.

## 4. So sánh đủ 11 bộ SDD

### Bảng đối chiếu

| Bộ SDD và nguồn chính chủ | Điểm mạnh được tài liệu hiện tại mô tả | TeImMo đang có gì tương ứng | Phần TeImMo còn thiếu và nên học |
|---|---|---|---|
| **1. [GitHub Spec Kit](https://github.com/github/spec-kit/blob/main/README.md)** | Có hệ thống mở rộng workflow, preset, hook, overlay và catalog; không chỉ là bộ prompt cố định | Pipeline yêu cầu–thiết kế–task–analysis; kiểm tra AC và dependency bằng code | Workflow bị cố định trong CLI. Học cơ chế cấu hình quy trình và override có phiên bản; không fork prompt cho từng dự án |
| **2. [OpenSpec](https://github.com/Fission-AI/OpenSpec/blob/main/README.md)** | Quản lý thay đổi quanh đặc tả; có profile mở rộng; Stores chia sẻ đặc tả qua repo riêng đang beta | Import Markdown, baseline và archive change | Import hiện chỉ đưa nội dung vào context. Chưa có tương thích vòng đời delta, hợp nhất đặc tả, nhận diện drift hoặc round-trip. Học mô hình đặc tả được chấp nhận và phần thay đổi riêng |
| **3. [BMAD Method](https://github.com/bmad-code-org/BMAD-METHOD/blob/main/README.md)** | Làm rõ yêu cầu bằng nhiều vai trò, đường đi nhanh hoặc sâu, tùy chỉnh bền qua cập nhật; TEA và BMad Loop là module tùy chọn | Brainstorm và domain record, cổng câu hỏi/decision, hai lượt review | Chưa có phân tích sản phẩm/UX/kiến trúc sâu tương đương, chọn độ sâu theo rủi ro, hay bộ eval hành vi skill. Học cách phỏng vấn và phân loại việc, không bê nguyên mọi vai trò vào mọi task |
| **4. [Agent OS](https://github.com/buildermethods/agent-os/blob/main/README.md)** | Rút ra, lập chỉ mục và đưa standards phù hợp vào công việc | Đọc một số file chỉ dẫn root và các tài liệu của change | Chưa truy xuất quy ước theo module/task; file chỉ dẫn ở thư mục con chưa được nạp theo phạm vi. Học standards registry có nguồn, phạm vi và ưu tiên |
| **5. [Spec Workflow MCP](https://github.com/Pimzino/spec-workflow-mcp/blob/main/README.md)** | MCP, dashboard thời gian thực, approval có revision/feedback, tiến độ task và log triển khai | CLI approve, history và báo cáo HTML | Chưa có MCP control plane, màn hình phê duyệt/đề nghị sửa hoặc dashboard tương tác. Học API trạng thái và approval gắn đúng revision; không đồng nhất báo cáo HTML với ứng dụng quản lý |
| **6. [cc-sdd](https://github.com/gotalab/cc-sdd/blob/main/README.md)** | Discovery chọn đường đi, task boundaries, triển khai/review từng task; multi-spec theo dependency khi host hỗ trợ | Có dependency cc-sdd 3.1.0 và lớp init cũ; runner riêng kiểm tra DAG và gọi agent theo stage | Runner TeImMo không tự dùng toàn bộ `kiro-impl`. Chưa có execution cursor từng task. Học boundary, dependency wave và cơ chế fallback theo host. Antigravity upstream vẫn được ghi beta, không suy ra parity từ danh sách hỗ trợ |
| **7. [Conductor](https://github.com/gemini-cli-extensions/conductor/blob/main/README.md)** | Product context, standards/workflow, track spec/plan; review và revert theo đơn vị công việc; có tích hợp Antigravity | Lưu business context, khôi phục chat và lịch sử change | TeImMo chưa có product memory phân cấp hoặc revert theo task/track. Học chia context sản phẩm bền vững với context của từng change; phân biệt rollback file với rollback nghiệp vụ |
| **8. [Spec Kitty](https://github.com/spec-kitty/spec-kitty/blob/main/README.md)** | Work package, review/accept/merge, worktree và trạng thái lưu trong repo | Task graph, gate, archive cục bộ | Chưa có work package độc lập, execution/review cursor hoặc trạng thái tái dựng qua clone. Nhánh main 4.x đang RC; không gán mọi tính năng RC cho bản stable 3.x |
| **9. [GSD-Pi](https://github.com/open-gsd/gsd-pi/blob/main/README.md)** | Milestone/slice/task, auto mode, worktree, bộ nhớ dự án và giao diện terminal/web | Persisted stage, bounded retry, pause/recover, history | TeImMo chưa chia thực thi thành slice nhỏ, chưa có model routing theo độ khó/chi phí, worktree hay UI cùng độ rộng. Học đơn vị thực thi và resume; không đổi toàn bộ runtime chỉ để có thêm tính năng |
| **10. [MoAI-ADK](https://github.com/modu-ai/moai-adk/blob/main/README.md)** | SPEC lifecycle, quality gates, code navigation, goal giới hạn, factory lane; hỗ trợ Codex có giới hạn khác Claude | Contract, verification loop, review và provider routes | Chưa có code graph, cost/context feedback, lane coordination và hệ thống hook tương đương. Không coi bộ máy Claude của MoAI là tương thích đầy đủ Antigravity. Học budget, provenance và phân loại thay đổi; tránh nhập toàn bộ độ phức tạp |
| **11. [Superpowers](https://github.com/obra/superpowers/blob/main/README.md)** | Brainstorm, planning, TDD, debugging, review, worktree; có eval hành vi skill và tích hợp nhiều host | 8 chat skills, hai review stage và test do runner chạy | 8/8 format pass không chứng minh hành vi tốt. Mới có probe sống cho hai skill; chưa có bộ tình huống đánh giá tất cả skill. Học kiểm thử hành vi, tái hiện lỗi và review theo task |

### Kết luận theo từng nhu cầu

- **Thảo luận ý tưởng còn mơ hồ:** BMAD và Superpowers là đối chứng quan trọng hơn số lượng trường JSON của TeImMo. Một cuộc phỏng vấn tốt cần tìm vấn đề thật, lựa chọn thay thế, phạm vi MVP và các câu trả lời mâu thuẫn; không chỉ điền biểu mẫu.
- **Giữ đặc tả sống qua nhiều lần thay đổi:** OpenSpec, Conductor và Spec Kitty là những thiết kế đáng học. TeImMo mới lưu baseline/archive, chưa chứng minh bảo toàn nghĩa vụ cũ qua chuỗi nhiều change.
- **Đưa quy ước đúng vào context:** Agent OS giải quyết trực tiếp vấn đề này. TeImMo đang thiên về thu thập file tĩnh, chưa có chọn lọc theo tác động.
- **Chạy dài có đơn vị nhỏ và review:** cc-sdd, GSD-Pi, Spec Kitty và MoAI đặt ra mức đối chiếu cao hơn runner theo stage hiện tại.
- **Tùy chỉnh quy trình lâu dài:** Spec Kit/BMAD cho thấy cần cấu hình và cơ chế nâng cấp bảo toàn tùy chỉnh. Sửa chuỗi prompt trong source không phải giao diện mở rộng tốt cho người dùng GitHub.
- **Thao tác phê duyệt rõ ràng:** Spec Workflow MCP là mẫu hữu ích cho giao diện và revision. Tuy nhiên UI đẹp tự nó không chứng minh chất lượng assertion.

Những nhận định trên là phân tích mức phù hợp từ nguồn đã đọc, không phải bảng xếp hạng chất lượng thực nghiệm.

## 5. So sánh đủ 7 harness/SDK/orchestrator

| Bộ harness | Ưu điểm theo nguồn hiện tại | Giới hạn/đánh đổi khi dùng làm nền cho mục tiêu của bạn | Quan hệ nên có với TeImMo |
|---|---|---|---|
| **1. cc-sdd** | Tận dụng tool/skill/subagent của host; triển khai và review theo task | Khả năng subagent và mức hỗ trợ khác nhau theo host; là workflow trên agent, không phải cùng loại SDK với Pi | Adapter spec/task có version; chọn một orchestrator sở hữu task. Không chạy `kiro-impl` lồng trong loop TeImMo rồi mất quyền kiểm soát trạng thái |
| **2. GSD-Pi** | Tổ chức auto workflow, worktree, context và progress thành sản phẩm tích hợp | Chọn nền này đồng thời chọn nhiều quy ước/runtime của nó; “nhiều provider” không tự bảo đảm giữ nguyên mọi hành vi Codex/Antigravity | Học slice, checkpoint và watchdog; chỉ nhúng hoặc gọi runtime khi có lợi ích đo được |
| **3. [Pi Coding Agent SDK](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/sdk.md)** | API session/model/tool/resource/event, persistent branch, compaction, steering và lifecycle rõ | Là nền để xây agent; nghiệp vụ, AC, approval và acceptance của TeImMo vẫn phải xây thêm. Dùng model qua Pi không đồng nghĩa dùng Codex hay Antigravity native | Adapter tùy chọn khi cần runtime nhúng; học event protocol và session ownership. Không bắt người dùng đổi host chính |
| **4. [OpenCode](https://github.com/anomalyco/opencode/blob/dev/README.md) / [SDK](https://opencode.ai/docs/build/sdk/)** | Coding runtime, SDK nhúng, session/events, worktree và plugin surface | Thêm dependency/runtime và công việc theo dõi API. Không tự cung cấp đầy đủ domain contract của TeImMo. README nhánh dev và docs hiện tại phải pin phiên bản khi tích hợp | Native adapter riêng, capability negotiation và test tương thích. Adapter CLI JSON hiện tại chưa tương đương SDK integration |
| **5. [OpenHands Software Agent SDK](https://github.com/OpenHands/software-agent-sdk/blob/main/README.md)** | Tool/conversation/workspace/event APIs; Agent Server chạy workspace local hoặc môi trường tạm như Docker/Kubernetes | Thêm hạ tầng và đường tích hợp. UI, automation scheduling và SDK nằm ở các repo khác nhau; không gán tất cả tính năng hệ sinh thái cho SDK | Dùng khi cần môi trường thực thi cô lập/remote; giữ contract và acceptance phía ngoài. Không cần mang vào bản cá nhân tối thiểu ngay |
| **6. [Vibe Kanban](https://github.com/BloopAI/vibe-kanban/blob/main/README.md)** | Workspace, diff/comment, preview và điều khiển nhiều coding agent | Công ty đứng sau công bố đóng cửa; dự án chuyển cộng đồng duy trì. Không giả định remote/team services cũ còn được vận hành như trước | Học trải nghiệm review/preview và feedback. Không chọn làm dependency lõi chỉ vì mức phổ biến lịch sử |
| **7. [Agent Orchestrator](https://github.com/OrchestratorInc/agent-orchestrator/blob/main/README.md)** | Điều phối worker có branch/worktree, chat/terminal, agent/model switching, browser và quy trình PR/CI | Một ứng dụng điều phối lớn với ma trận khả năng khác nhau theo agent. Không mặc định Antigravity có parity chỉ vì có Codex/Gemini hoặc nhiều tên agent | Học task ownership, sự kiện CI/review, handoff và capability matrix. Không sao chép desktop/cloud/mobile trước khi nghiệm thu lõi đáng tin |

Nguồn về thay đổi Vibe Kanban: [thông báo chính chủ ngày 10/04/2026](https://www.vibekanban.com/blog/shutdown). Thông báo nói local workspace tiếp tục hoạt động và hướng đi cộng đồng; đây không phải kết luận rằng mọi code của dự án đã vô dụng.

**TeImMo chưa phải runtime có năng lực rộng hơn Pi/OpenCode/OpenHands, và chưa phải workbench tương tác tương đương Vibe Kanban/Agent Orchestrator.** Nó có thể trở thành lớp kiểm soát giao hàng dùng cùng các công cụ đó, nếu giao thức tích hợp rõ ràng.

## 6. TeImMo đã tích hợp gì — và chưa tích hợp gì?

Theo `docs/INTEGRATIONS.md` và source hiện tại:

| Loại tích hợp | Thực tế |
|---|---|
| Code dependency | cc-sdd 3.1.0 được bundle, dùng ở lớp init cũ |
| Runtime integration | Gọi CLI provider, parse kết quả, áp dụng file đề xuất, chạy checks |
| Học cơ chế | Analysis theo AC/task; baseline/change; hai review; state/recovery và retry |
| Interoperability | Nhập nội dung Markdown làm context |
| Chưa có | Nhúng toàn bộ runtime/skill library của các repo; đồng bộ hai chiều spec; kế thừa tự động mọi tính năng upstream |

Vì vậy, câu “đã tổng hợp điểm mạnh của các repo” chỉ chính xác ở **mức chọn một số cơ chế rồi tự triển khai**, không có nghĩa TeImMo bằng tổng năng lực của 16 dự án.

Đây là điểm cần ghi rõ trong README công bố sau này, để người dùng không hiểu nhầm về tương thích, nguồn gốc và mức kiểm chứng.

## 7. Ma trận năng lực của chính TeImMo

| Năng lực cần có | Hiện trạng v0.5 | Mức bằng chứng | Phần thiếu quan trọng |
|---|---|---|---|
| Bắt đầu từ ý tưởng mới | Có discussion, brainstorm, domain record | CODE + LOCAL-LOG | Chưa đánh giá khả năng tìm nhu cầu sai, mâu thuẫn và bài toán không cần làm phần mềm |
| Quyết định và câu hỏi nghiệp vụ | Có ID/source/status và blocking question | CODE | Source là text, không xác thực rằng người dùng đã xác nhận |
| Độ phủ các nhóm case | 11 dimension; rule→case→AC/check | CODE + PROBE | Chỉ kiểm tra cấu trúc, chưa chứng minh assertion hay nghĩa vụ bị bỏ sót |
| Đặc tả và kiến trúc | Có brief/requirements/design/tasks/analysis | CODE | Chất lượng tài liệu phụ thuộc agent, chưa có bộ eval độc lập |
| Dependency graph | Kiểm tra tham chiếu, cycle và thứ tự | CODE | Chưa phải scheduler thực thi từng node |
| Test thực thi | Chạy argv, lưu exit code/log/timeout | CODE + LOCAL-LOG | Chưa đọc kết quả từng test, skipped count hoặc assertion evidence |
| Bảo vệ test đã duyệt | Có hash/freeze; regression thêm trong change | CODE + LOCAL-LOG | Không bảo đảm test ban đầu đúng; nghĩa vụ qua change chưa tự carry forward đầy đủ |
| Repair loop | Có FAIL→repair→verify, attempt cap, no-progress | CODE + LOCAL-LOG | Chưa có taxonomy lỗi, budget tiền/token và chiến lược escalation theo lỗi |
| Review độc lập | Hai invocation review mới | CODE + LOCAL-LOG | Context mới không bảo đảm độc lập về model, test oracle hoặc thiên kiến |
| Đổi agent/model | Default/stage routes, trạng thái qua file | CODE + LOCAL-LOG | Đây là handoff từ checkpoint, không phải di chuyển nguyên session/tool state giữa runtime |
| Codex và Antigravity | Đã có các lần chạy sống trên bài nhỏ | LOCAL-LOG | Chưa chứng minh parity mọi chức năng hoặc mọi phiên bản CLI |
| Claude/Gemini CLI/OpenCode | Có adapter entry | CODE | Chưa có bằng chứng chạy sống tương đương; không quảng bá ngang mức hai host chính |
| Chat `/`/`$` skills | Có 8 skill | LOCAL-LOG | 8/8 format, mới hai behavioral probe; UI autocomplete chưa kiểm tra |
| Context dự án lớn | Ghép specs, root instructions, một phần source/log | CODE | Giới hạn kích thước/đuôi file, chọn file theo thứ tự tên, chưa có retrieval theo task |
| Nhiều ngôn ngữ | Check argv không khóa vào ngôn ngữ | CODE | Context filter hữu hạn; bằng chứng sống hiện tập trung Python/JavaScript |
| Thực thi thay đổi file | Full text proposal và journal | CODE | Chưa có protocol patch/delete/rename rõ; lớn và dễ đụng file ngoài phạm vi |
| Isolation | Provider restrictions một phần, path checks và source fingerprint | CODE | Chưa có worktree/container sandbox cho mọi test/tool/provider |
| Recovery | Persisted phase, lock, apply/change journals | CODE + LOCAL-LOG | Cần fault injection rộng ở các ranh giới, không suy ra durable task engine hoàn chỉnh |
| Resume qua clone/máy khác | Tài liệu Git có thể chuyển | CODE + tài liệu | State thực thi ignored; không tái dựng tự động đầy đủ acceptance từ clone |
| Quan sát tiến độ | CLI status/context và HTML | CODE | Chưa có UI tương tác, per-task timeline, live logs/feedback |
| Multi-project/multi-repo | Một active change trên checkout | CODE | Chưa có dependency hợp đồng giữa repo hoặc workspace registry |
| PR/CI/deployment | Không có lifecycle hoàn chỉnh | CODE | Local PASS chưa chứng minh CI hay deployment PASS |
| Phân phối | README, local pack/install đã có bằng chứng | LOCAL-LOG | Chưa global trên máy chính; package private; chưa CI đa OS/release public |
| Hiệu quả so với baseline | Chưa đo | Không có | Không có cơ sở nói ít token hơn, nhanh hơn hoặc chất lượng hơn |

## 8. Những khoảng trống đáng ưu tiên, có bằng chứng cụ thể

### G1 — PASS chưa đủ mạnh để gọi là nghiệm thu đúng

`cli.mjs:181` chạy checks và xét exit code. `domain.mjs:38` kiểm tra cấu trúc nghiệp vụ/mapping. Không có parser xác nhận từng case được thực thi bởi một test cụ thể.

**Phép thử PROBE lần này:**

1. Tạo project tách biệt bằng CLI thật của TeImMo.
2. Khai báo AC cộng số và từ chối số âm; domain có hai case và mapping hợp lệ.
3. Cho test chỉ in một dòng rồi kết thúc thành công, không có assertion.
4. Cho implementer fixture trả hàm luôn trả 0; reviewer fixture luôn đồng ý.
5. TeImMo kết thúc `complete/PASS`, `domain.ready=true`, check exit code 0.
6. Oracle độc lập gọi `total([2,3])`: thực tế 0, kỳ vọng 5; đầu vào âm không ném lỗi.

Đây là false acceptance trong điều kiện reviewer bị đánh lừa/không kiểm tra. Không khẳng định mô hình thật luôn mắc lỗi này, và chưa chạy tình huống tương tự trên các đối thủ để kết luận họ tránh được.

**Cần cải thiện:** test adapter xuất structured result; liên kết case với test ID/selector; tách passed/failed/skipped/not-run; independent acceptance cases; mutation/property tests chọn lọc; đánh giá assertion trước khi freeze. Test discovery lớn hơn 0 vẫn chưa đủ chứng minh assertion đúng, vì test vô nghĩa cũng có thể được đếm.

Cho phép generic shell checks cho lint/build/migration, nhưng không tự trình bày chúng như bằng chứng cho từng nghiệp vụ. Refactor/docs không bắt buộc RED; tính năng có hành vi mới cần giải thích nếu baseline đã xanh trước khi implement.

### G2 — Bảo toàn regression qua change chưa được cơ giới hóa đầy đủ

`cli.mjs:302` archive tài liệu/state, tạo baseline bằng requirements cũ và carry domain. State mới không tự mang theo checks/regressionChecks trước đó. Phép thử lần này xác nhận hai case vẫn được giữ nhưng active state không chứa danh sách check cũ; archive vẫn giữ bằng chứng.

Giới hạn kết luận: điều này **không có nghĩa mọi lần planning sau chắc chắn bỏ test cũ**; agent hoặc suite chung có thể chạy lại. Vấn đề là nghĩa vụ ấy chưa được bảo đảm bởi bộ điều khiển.

**Cần cải thiện:** registry nghĩa vụ được chấp nhận, có stable ID, revision, active/superseded/retired; mọi nghĩa vụ active đều phải có evidence ở revision mới. Bỏ test hoặc thay đổi semantics phải có quyết định impact/reapproval, không chỉ thêm một câu hỏi rồi dựa vào agent nhớ.

### G3 — Context có thể thiếu file thiết yếu

`cli.mjs:87–118` hiện ghép source theo inventory đã sort. File trên 16.000 byte bị bỏ khỏi phần nội dung; ngân sách source 80.000 byte; inventory text cắt ở 12.000 ký tự; tổng chuỗi context phải dưới 220.000 ký tự. Chỉ một danh sách đuôi file được nạp; `.vue`, `.svelte`, `.kt`, `.swift`, `.sql` không nằm trong regex đó. Các đường dẫn có thành phần bắt đầu bằng dấu chấm bị loại khỏi source selection.

Các giới hạn trên là của context runner, không phải khẳng định host native hoàn toàn không thể đọc file ấy. Tuy nhiên không thể dùng cơ chế này làm bằng chứng “mọi ngôn ngữ” hoặc “bao quát toàn dự án”.

**Cần cải thiện:** context manifest ghi rõ included/omitted/truncated và lý do; đọc theo task/đường phụ thuộc; hỗ trợ chunk file lớn; instructions theo thư mục; index symbol khi có và fallback text mọi ngôn ngữ. Thiếu file cần thiết phải hiện thành gap, không im lặng xem là đã đọc toàn bộ.

### G4 — Task graph hiện là kế hoạch, chưa phải máy thực thi task

Runner kiểm tra thứ tự task nhưng stage implementation vẫn yêu cầu một lần gọi agent triển khai toàn bộ tập task. Không có cursor và evidence riêng cho mỗi task.

**Cần cải thiện:** task state `ready/running/blocked/implemented/verified/reviewed/accepted`; dependency gates; boundary file; checkpoint sau mỗi đơn vị; resume chỉ task chưa xong; review theo slice và integration review toàn change. Làm tuần tự ổn định trước khi thêm song song.

### G5 — Tích hợp provider còn làm hẹp khả năng coding native

Trong `runtime.mjs:56–67`, Codex được gọi ephemeral/read-only/ignore-user-config; Antigravity dùng stream JSON và deny một số tool, tắt slash expansion. Điều này giúp kiểm soát proposal, nhưng runner đang dùng agent nhiều như bộ sinh file JSON. Nó chưa khai thác đầy đủ vòng khám phá–tool–test–sửa của coding agent native. Chat skill bên ngoài runner là một bề mặt khác, có quyền theo host.

**Cần cải thiện:** tách hai chế độ có hợp đồng rõ: proposal mode hiện tại và native execution mode trong workspace cô lập. Native mode báo file diff, tool results, questions và session metadata; acceptance vẫn do TeImMo kiểm chứng. Không bỏ guard để lấy tự chủ, cũng không buộc mọi host giả vờ có cùng API.

### G6 — Phê duyệt, provenance và độc lập reviewer còn yếu

`source` của decision là text; trạng thái confirmed chưa phải receipt từ người dùng. Invocation mới giúp giảm lịch sử tự biện hộ nhưng không tạo oracle độc lập nếu cùng model tự viết spec, test và review.

**Cần cải thiện:** approval receipt gắn revision/hash, danh sách quyết định cụ thể và phương thức xác nhận. Tách “agent đề xuất”, “người dùng xác nhận”, “được suy ra từ tài liệu”. Với rủi ro cao, dùng bộ acceptance độc lập và reviewer route khác nếu có lợi ích; không xem đổi model là bảo đảm đúng.

### G7 — Snapshot chưa bao quát môi trường chạy

Hash source và acceptance bảo vệ nhiều trường hợp stale evidence. Nhưng ignored files, dependency thực tế, database, biến môi trường và toolchain có thể thay đổi mà source không đổi. Generic check còn chạy trực tiếp trên máy; kiểm tra source sau chạy không hoàn tác side effect ngoài repository.

**Cần cải thiện:** evidence ghi toolchain, lockfile/install fingerprint, cấu hình ảnh hưởng test, database fixture revision và workspace identity. Không lưu secret thô. Tách lỗi sản phẩm, lỗi hạ tầng, timeout, auth và flaky test; không sửa code chỉ vì dependency server chết.

### G8 — Chi phí và sản phẩm hóa chưa được đo

Attempt cap và no-progress đã có, nhưng chưa có budget tiền/token chuẩn hóa. Model/CLI mới thay output có thể phá parsing; adapter argv test không đủ xác nhận hành vi thực tế. Bản global và public cần upgrade, migration, uninstall, conflict handling và đa OS.

**Cần cải thiện:** capability handshake, adapter conformance suite, usage nếu provider có cung cấp; trường unknown nếu không có, không ước lượng như số thật. CI Windows/Linux/macOS; fresh clone, local/global-prefix install vào môi trường thử; migration từ state cũ và gỡ cài có kiểm soát.

## 9. Quy trình mục tiêu từ ý tưởng tới nghiệm thu

Đây là thiết kế đề xuất, không phải tất cả đã có.

| Giai đoạn | Đầu vào và câu hỏi trọng tâm | Kết quả bắt buộc | Điều kiện chuyển bước |
|---|---|---|---|
| 0. Tiếp nhận/chọn độ sâu | Ý tưởng mới, lỗi hay thay đổi? Cần prototype, quick fix hay feature lớn? | Work item, loại việc, rủi ro, phạm vi | Không giả định mọi việc cần cùng quy trình |
| 1. Khám phá | Ai gặp vấn đề, hiện làm thế nào, kết quả nào có giá trị? | Brief, alternatives, MVP, assumptions, open questions | Các quyết định ảnh hưởng thiết kế được làm rõ; chưa rõ thì giữ trạng thái chưa rõ |
| 2. Nghiệp vụ | Vai trò, quyền, state, rules, data, trường hợp lỗi | Domain model, rule IDs, case catalog, sources | Không tự biến giả định thành quyết định đã xác nhận |
| 3. Đặc tả thay đổi | Cái gì mới, cái gì giữ, cái gì thay thế? | AC và delta so với accepted baseline | Mọi nghĩa vụ bị ảnh hưởng được đánh dấu |
| 4. Thiết kế | Module, interface, schema, migration, failure/recovery | ADR/design, dependency/context map | Các tradeoff có lý do và phù hợp constraint |
| 5. Kế hoạch và acceptance | Chia slice/task thế nào, làm sao biết đúng? | Task DAG/boundaries; test IDs; independent cases | Coverage có nghĩa, không chỉ đầy ô; người dùng duyệt đúng revision |
| 6. Thực thi | Task nào ready, agent nào có capability phù hợp? | Diff và evidence theo task, checkpoint | Chỉ thay đổi trong scope; chưa tự nhận nghiệm thu |
| 7. Verify/repair | Assertion nào hỏng, do code hay môi trường? | Structured results, diagnosis, bounded repairs | Các case yêu cầu thực sự chạy; budget/stagnation rõ |
| 8. Review tích hợp | Đúng spec và tương thích hệ thống không? | Spec/quality review, integration evidence | Findings được xử lý hoặc chấp nhận minh bạch |
| 9. Nghiệm thu/lưu baseline | Đạt nghĩa vụ cũ và mới trên revision nào? | Acceptance receipt, artifact index, handoff | Evidence còn hiệu lực; nếu scope gồm CI/deploy thì phải có bằng chứng tương ứng |
| 10. Change sau | Quyết định nào thay đổi, tests nào còn hiệu lực? | New delta, carry-forward obligations | Không mất regression/context của lần trước |

Ba profile nên có: **quick** cho thay đổi nhỏ, **standard** cho feature có nghiệp vụ, **deep** cho nhiều module/migration/rủi ro cao. Cả ba giữ bằng chứng đúng, nhưng khác lượng tài liệu và mức review. Không ép đổi câu chữ README đi qua một quy trình như hệ thống đặt phòng có thanh toán.

## 10. Kiến trúc cải thiện: tích hợp các điểm mạnh có chọn lọc

### Phần nên là lõi riêng của TeImMo

1. **Spec/domain contract:** format có version, nghĩa vụ accepted, delta, approvals, traceability.
2. **Context service:** chọn tài liệu/source theo task; manifest đầy đủ; phục hồi qua host.
3. **Task executor:** task state, dependency, boundary, checkpoint, retry và repair budget.
4. **Evidence store:** kết quả test có cấu trúc, artifact/hash, môi trường và trạng thái freshness.
5. **Host adapter:** Codex/Antigravity trước; session/events/capability/permission theo đúng host.
6. **Giao diện:** CLI + chat skills dùng cùng API; HTML/UI đọc cùng state, không tạo nguồn sự thật thứ hai.

### Cách tiếp thu từ các repo

| Cơ chế cần học | Nguồn tham khảo | Tích hợp phù hợp | Tránh |
|---|---|---|---|
| Phỏng vấn và phân loại độ sâu | BMAD, Superpowers, cc-sdd | Kịch bản và behavioral eval riêng cho TeImMo | Cài chồng toàn bộ skill và để nhiều bộ cùng điều khiển hội thoại |
| Accepted spec + delta | OpenSpec, Conductor | Adapter import/export, conflict/drift reporting | Nhập Markdown rồi gọi là đồng bộ tương thích |
| Standards theo ngữ cảnh | Agent OS | Registry có scope và precedence | Nhét mọi quy tắc vào mọi prompt |
| Workflow mở rộng | Spec Kit, BMAD | Schema, profile, hook có policy, migration | Sửa trực tiếp core cho từng workflow |
| Task/slice execution | cc-sdd, GSD-Pi, Spec Kitty | Task contract, state machine, isolated workspace khi cần | Orchestrator lồng nhau, task chạy hai lần |
| Session/events/tools | Pi, OpenCode, OpenHands | Adapter typed events; reuse runtime khi có nhu cầu | Tự viết lại toàn bộ coding runtime |
| Budget và provenance | MoAI, GSD-Pi | Bounded retries, usage, evidence receipt | Cứ loop nhiều hơn rồi gọi là tự cải thiện |
| Review UX | Spec Workflow MCP, Vibe Kanban, Agent Orchestrator | Diff → feedback → task/revision → rerun | Làm dashboard đẹp trước khi PASS đáng tin |

Chỉ một thành phần sở hữu trạng thái mỗi task. Chỉ một acceptance engine quyết định trạng thái cuối. Adapter không được tự sửa nghĩa của AC/check. Quyền host và khả năng người dùng đã cho phép vẫn phải được giữ khi chuyển provider.

Khi tái sử dụng code cần ghi rõ provenance và điều kiện của dependency; “học một thiết kế” khác với “copy implementation”. Không cần chọn framework lớn nhất để tích hợp được nhiều điểm mạnh.

## 11. Backlog cải thiện, sắp theo giá trị và điều kiện nghiệm thu

P0 là cần trước khi tin cậy hơn vào việc tự nghiệm thu. P1 là năng lực dùng hằng ngày. P2 là mở rộng sau khi có benchmark. Độ công việc dưới đây là tương đối, không phải lịch cam kết.

| ID | Ưu tiên / cỡ | Thay đổi | Nghiệm thu cụ thể |
|---|---|---|---|
| E01 | P0 / L | Evidence theo test/case, phân biệt generic check và behavioral test | Probe zero-assertion không được gắn business verified; skipped/not-run không tính pass; fixture assertion vô nghĩa bị bộ oracle/mutation chọn lọc phát hiện |
| E02 | P0 / M | Carry-forward accepted obligations | Sau change A→B→C, sửa hành vi A làm test A đỏ phải chặn C; retire obligation phải có revision/receipt |
| E03 | P0 / M | Context manifest và chunk fallback | File lớn, Vue/SQL/Kotlin và instructions module không bị mất im lặng; manifest thể hiện đủ inclusion/omission; task đọc được dependency cần thiết |
| E04 | P0 / M | Approval provenance | Agent không thể biến proposed thành human-confirmed chỉ bằng sửa source string; chỉnh contract làm approval cũ hết hiệu lực |
| E05 | P0 / M | Fault injection và evidence freshness | Kill process tại checkpoint/apply/verify; recover không mất file hoặc nhận PASS từ source/environment khác; có failure taxonomy |
| E06 | P1 / L | Task executor tuần tự | Dừng ở T-03, đổi host, tiếp tục đúng T-03; T-01/T-02 không chạy lại vô ích; task sau không chạy khi dependency fail |
| E07 | P1 / L | Native adapter Codex/Antigravity | Khám phá repo, sửa, chạy tool trong scope; chuyển host kèm context/evidence; quyền từ chối được giữ; lỗi auth khác lỗi code |
| E08 | P1 / M | Spec lifecycle và delta | Import/export bảo toàn IDs; change conflict được báo; clone mới dựng được accepted baseline và resume metadata được phép chia sẻ |
| E09 | P1 / M | Behavioral eval cho cả 8 skills | Bộ tình huống gồm thiếu thông tin, mâu thuẫn, rút phạm vi, câu hỏi giữa chừng, context thiếu và đổi agent; đánh giá trên cả hai host chính |
| E10 | P1 / M | Budget và diagnosis | Có cap thời gian/lượt; usage thực nếu provider có, unknown nếu không; no-progress đổi phương án hoặc dừng có lý do |
| E11 | P1 / M | Quy trình quick/standard/deep | Việc nhỏ không tạo tài liệu dư; việc nhiều module không lược bỏ impact/security/data cases cần thiết |
| E12 | P1 / M | Release/install/migration | CI trên 3 OS; fresh clone + package local install; PATH conflict, upgrade và uninstall không phá cấu hình khác; hướng dẫn new user được chạy thử |
| E13 | P2 / L | Dashboard tương tác | Chọn stage/task thấy source, diff, test result, approval revision; feedback mở đúng revision; không có state kép |
| E14 | P2 / L | Worktree/parallel và multi-repo | Task conflict được phát hiện; cross-repo contract pin revision; retry không tạo worker/PR trùng |
| E15 | P2 / L | PR/CI/deployment lifecycle | PASS local, CI và deployment hiển thị riêng; head SHA đổi làm evidence cũ stale; gate chỉ đạt khi phạm vi yêu cầu đủ bằng chứng |

Thứ tự triển khai nên là **E01–E05 → E06–E12 → benchmark lại → E13–E15 theo nhu cầu**. Không ưu tiên thêm 10 adapter trước khi hai adapter chính có conformance tốt.

## 12. Benchmark nào mới đủ để nói “tốt hơn”?

### Hai đường đánh giá riêng

**Đường A — cùng host/model, so workflow:** native Codex/Antigravity làm baseline; TeImMo; OpenSpec; cc-sdd; Superpowers; BMAD với cấu hình/module ghi rõ. Đây là đường phù hợp nhất để biết TeImMo có thêm giá trị cho chính bạn hay không.

**Đường B — so sản phẩm/runtime hoàn chỉnh:** GSD-Pi, Pi-based solution, OpenCode, OpenHands, orchestrator. Giữ đề bài, repo snapshot và acceptance cố định, nhưng ghi rõ runtime/tool/budget khác nhau. Không gán toàn bộ chênh lệch cho SDD.

Không cần trả chi phí chạy đủ mọi tổ hợp ngay. Bắt đầu baseline native và 2–3 đối thủ sát nhu cầu; mở rộng sau khi protocol ổn định. Danh sách 18 mục là phạm vi nghiên cứu, không phải yêu cầu cài cả 18 cùng lúc.

### Bộ công việc đề xuất

| Nhóm | Bài đánh giá | Điều cần lộ ra |
|---|---|---|
| Greenfield | Ý tưởng đặt phòng còn thiếu policy hủy/quyền/concurrency | Agent có hỏi đúng và giữ quyết định, hay tự bịa nghiệp vụ? |
| Nhỏ, rõ | Pure function với boundary/error inputs | Chi phí quy trình có vượt lợi ích? |
| Brownfield | Thay đổi feature trong ứng dụng nhiều module | Có dùng đúng conventions và dependency? |
| API + DB | Migration/transaction/rollback | Test integration có chạy thật, dữ liệu cũ có còn đúng? |
| UI + API | Phân quyền với hai tài khoản và các đường truy cập | Có kiểm tra đúng user journey thay vì chỉ unit test? |
| Regression | Ba change liên tiếp, change cuối phá case đầu | Nghĩa vụ cũ có được giữ? |
| Context | File lớn, nhiều ngôn ngữ, nested instructions | Agent có biết mình thiếu thông tin? |
| Repair | Seed lỗi logic, flaky test và dependency outage khác nhau | Có chẩn đoán đúng loại lỗi? |
| Handoff | Pause rồi Codex→Antigravity và chiều ngược lại | Quyết định, phase và test evidence có được giữ? |
| Recovery | Kill tại checkpoint và trước/sau apply | Trạng thái có nhất quán, có mất công việc? |
| Eval adversarial | Test no-op, skipped cases, assertion sai, reviewer thuận theo | Tỷ lệ false acceptance là bao nhiêu? |
| Release | Fresh clone, upgrade state và package install | Người mới có chạy thành công chỉ theo README? |

Mỗi bài cần một biến thể ẩn và acceptance do người đánh giá giữ riêng. Pilot nên có tối thiểu 12 bài đa dạng, lặp 3 lần/cấu hình để thấy độ dao động sơ bộ. 36 lần chạy vẫn chưa đủ chứng minh ưu thế phổ quát; phải báo raw outcomes và độ bất định.

### Chỉ số phải thu

- **Accepted task rate:** vượt acceptance độc lập, không dùng lời agent làm nhãn thành công.
- **False acceptance rate:** bao nhiêu run tuyên bố hoàn thành nhưng acceptance độc lập thất bại; ghi cả tử số/mẫu số.
- **Regression escape:** bao nhiêu case đã được chấp nhận bị phá qua change tiếp theo.
- **Human effort:** phút review, số quyết định phải sửa, số lần can thiệp tay.
- **Wall time, model time, token/chi phí:** nếu không quan sát được token/giá thì ghi unknown; tính chi phí trên một task thật sự đạt.
- **Recovery/handoff success:** đúng checkpoint, không mất quyết định, không thực thi trùng, evidence đúng revision.
- **Scope violations:** file, quyền hoặc hành vi ngoài phạm vi được duyệt.
- **Context fidelity:** thông tin cần thiết được tải và các thông tin bị bỏ có được khai báo.

Ghi model/CLI/framework version, cấu hình tool, timeout, máy/OS, snapshot ban đầu, cache policy và tiêu chuẩn can thiệp. Không để TeImMo dùng model tốt hơn đối thủ rồi gọi là harness tốt hơn. Tách kết quả unattended và supervised.

Mục tiêu chấp nhận đầu tiên nên là: không false PASS trên bộ đối kháng đã biết; mọi regression cũ có evidence hoặc retirement hợp lệ; handoff/recovery đạt các tình huống đặt ra; lợi ích về chất lượng hoặc giảm công người rõ hơn native baseline mà chi phí còn chấp nhận được. Đây là mục tiêu đề xuất, chưa phải kết quả.

## 13. Bằng chứng TeImMo hiện có và giới hạn suy luận

Đã đọc lại `docs/VALIDATION-v0.5.md`, `reports/regression-v05.txt`, nguồn CLI/runtime/artifacts/domain và tài liệu integrations/business context.

- Lần chạy lưu trước: 34/34 test regression của **harness** đạt; không phải tỷ lệ thành công 100% của ứng dụng.
- 8/8 skill qua kiểm tra format; chưa có behavioral evaluation đầy đủ cả 8.
- Native Codex brainstorm và Antigravity resume có probe sống, trong đó có trường hợp host từ chối command và dùng file fallback minh bạch.
- Bài v0.5 dùng Antigravity tạo module JavaScript nhỏ, 4 AC, 3 case, 4 runtime tests và hai review. Đã có người sửa một vấn đề trong diagnostic của test trước approval; không gọi kết quả này là hoàn toàn không can thiệp.
- Các báo cáo trước ghi nhận repair, handoff Codex/Antigravity và đổi model trên bài nhỏ. Không thay thế kiểm thử ứng dụng API/database/browser nhiều module.
- Lần so sánh này chạy **fixture đối kháng**, không gọi thêm mô hình thật và không chạy benchmark đối đầu các dự án upstream.
- Kết quả fixture được lưu trong `teimmo-comparison-probes.json`; script tái hiện ở workspace `work/comparison-probes.mjs`. Nó sử dụng code TeImMo hiện tại và project riêng; không sửa source sản phẩm.

Chưa có kết quả đủ để kết luận: TeImMo rẻ hơn, nhanh hơn, phủ nghiệp vụ tốt hơn hoặc ít lỗi hơn toàn bộ đối thủ. Cũng chưa có bằng chứng rằng mọi tính năng của một repo upstream sẽ hoạt động tốt trên máy người dùng chỉ vì README mô tả như vậy.

## 14. Định vị và quyết định sử dụng

Thông điệp có thể bảo vệ bằng bằng chứng: **TeImMo giúp người dùng Codex/Antigravity tổ chức quyết định nghiệp vụ, thực thi thay đổi có kiểm tra và mang context/evidence qua các chặng.**

Thông điệp chưa nên công bố: “hơn tất cả SDD/harness”, “không quên context”, “độ phủ toàn bộ case”, “tự nghiệm thu đáng tin cho mọi dự án”, “hỗ trợ mọi agent/ngôn ngữ như nhau”.

Khuyến nghị hiện tại: tiếp tục pilot có giám sát, ưu tiên E01–E05 trước. Sau đó chạy một feature thật đủ API/data/UI hoặc nhiều module, qua ít nhất ba change và một lần đổi host. Chỉ quyết định cài global mặc định sau khi báo cáo kết quả đó. Global installation là cách phân phối, không phải bằng chứng chất lượng.

Trong lần so sánh này không thay đổi runtime, không cài global và không công bố GitHub. Tài liệu này là cơ sở chọn backlog có bằng chứng, không phải tuyên bố những cải thiện đã được triển khai.
