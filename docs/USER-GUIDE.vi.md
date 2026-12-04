# TeImMo — Hướng dẫn sử dụng đầy đủ

**Từ 0.7.8, bắt đầu bằng một lệnh:** trong thư mục sản phẩm chạy `teimmo setup` (đã cài CLI), hoặc `npx --yes teimmo@latest setup` nếu không cài global. Lệnh gộp khởi tạo Git khi cần, tạo discovery/domain và cài 8 skill; ý tưởng có thể cung cấp sau trong brainstorm. Nếu dùng bản npx từ cache, xóa/di chuyển cache có thể làm bridge mất đường dẫn: chạy lại setup để nối lại.

Sau setup, mở workspace đó trong agent, tải lại skill/chat rồi gọi `$teimmo-brainstorm` (Codex) hoặc `/teimmo-brainstorm` (Antigravity). Không chạy lại new/domain init trên workspace đã được setup. Có thể chạy setup nhiều lần: nó giữ nguyên yêu cầu, config và checkpoint, không tự duyệt hay gọi model. Các bước new/domain init/skills install bên dưới vẫn dành cho thao tác nâng cao và tương thích phiên bản cũ.

Áp dụng cho **0.7.7**, beta dùng có giám sát. TeImMo giữ yêu cầu, quyết định nghiệp vụ, test và tiến độ trong file của dự án; agent có thể đọc lại khi đổi chat. Bạn vẫn quyết định nghiệp vụ, kiểm tra kế hoạch và phê duyệt nghiệm thu. Xem [kết quả đo và giới hạn](VALIDATION-v0.7.7.md).

## 1. Chuẩn bị

- Node.js 22 trở lên, npm, Git. Kiểm tra bằng `node --version`, `npm --version`, `git --version`.
- CLI của agent đã cài và đăng nhập bằng tài khoản của bạn. Codex dùng `codex`; Antigravity dùng `agy`. App/IDE không tự bảo đảm rằng CLI đã sẵn sàng.
- Runtime/compiler, database và test dependencies mà sản phẩm của bạn cần. TeImMo không cung cấp mọi toolchain.
- Python 3.12 nếu chạy toàn bộ test của chính TeImMo hoặc dùng adapter Python; ứng dụng Node không bắt buộc dùng Python để viết test.

Không đưa token, mật khẩu hoặc thông tin đăng nhập vào config dự án. Đăng nhập qua CLI chính thức của nhà cung cấp. Một lượt chat và một lượt runner gọi CLI có thể sử dụng quota riêng; TeImMo chưa tính chi phí model chuẩn hóa.

## 2. Clone và kiểm tra cài đặt

### Cài nhanh từ npm — dành cho người dùng

```sh
npm i -g teimmo
teimmo --help
```

Sau đó tạo thư mục sản phẩm, `git init`, rồi chạy `teimmo new "Ý tưởng của bạn"`, `teimmo domain init`, `teimmo skills install`, `teimmo doctor codex` và `teimmo run`. Dùng `teimmo COMMAND` thay cho `node $teimmoCli COMMAND` trong hướng dẫn bên dưới; không cần clone công cụ hay tự đặt biến đường dẫn nếu dùng bản npm.

Cài riêng vào dự án: `npm i -D teimmo`, sau đó `npx teimmo COMMAND`. TeImMo không cài hộ agent/model hoặc toolchain của sản phẩm. Các skill vẫn được cài riêng trong `.agents/skills` của từng dự án. Dùng proposal mode mặc định trước.

### Clone source — dành cho phát triển hoặc không cài global

Clone repository chính thức:

```sh
git clone https://github.com/VinhTimoon/TeImMo.git TeImMo
cd TeImMo
npm ci
node cli.mjs --help
```

Không cần cài global. `npm ci` cài dependency theo lockfile; không cài hộ Codex/Antigravity. Người muốn kiểm chứng hoặc đóng góp chạy thêm `npm test` sau khi chuẩn bị Python.

### Windows PowerShell

Từ thư mục clone, lưu đường dẫn CLI trước khi chuyển sang dự án:

```powershell
$teimmoCli = (Resolve-Path .\cli.mjs).Path
New-Item -ItemType Directory -Path D:\Projects\my-app | Out-Null
Set-Location D:\Projects\my-app
git init
node $teimmoCli new "Công cụ đặt phòng họp cho nhóm nhỏ, tránh trùng lịch"
node $teimmoCli domain init
node $teimmoCli skills install
node $teimmoCli doctor
```

Nếu thư mục đã tồn tại, chuyển đến đó thay vì tạo lại. Chạy ở **đúng gốc Git**. Không chạy `new` hoặc `domain init` lại để đặt lại dự án đã có TeImMo.

### macOS/Linux

```sh
TEIMMO_CLI="$(pwd)/cli.mjs"
mkdir -p "$HOME/Projects/my-app"
cd "$HOME/Projects/my-app"
git init
node "$TEIMMO_CLI" new "Công cụ đặt phòng họp cho nhóm nhỏ, tránh trùng lịch"
node "$TEIMMO_CLI" domain init
node "$TEIMMO_CLI" skills install
node "$TEIMMO_CLI" doctor
```

Các lệnh tiếp theo dùng PowerShell; trên shell khác thay `$teimmoCli` bằng `"$TEIMMO_CLI"` hoặc đường dẫn tuyệt đối của CLI. Bộ kiểm tra đa OS đã được cấu hình trong GitHub Actions; xem kết quả CI của repo thật trước khi suy rộng bằng chứng Windows sang máy của bạn.

## 3. Chọn agent và ngân sách

Từ gốc dự án:

```powershell
node $teimmoCli switch codex YOUR_CODEX_MODEL_ID
agy models
node $teimmoCli route review antigravity gemini-4-hydrogen-low
node $teimmoCli status
```

Thay model Codex bằng ID tài khoản được phép dùng. Hydrogen Low là model được dùng trong lượt kiểm thử Antigravity mới nhất của chủ dự án; người khác kiểm tra ID thực tế bằng `agy models`. Không dùng tên hiển thị hoặc tên rút gọn thay cho ID.

`switch` đổi route mặc định; `route review` ghi đè riêng hai bước review và vẫn còn hiệu lực sau lần `switch` tiếp theo. Để mọi bước theo agent mặc định: `node $teimmoCli route review default`. Có thể đặt route riêng cho `discussion`, `analysis`, `repair`, `review-spec`, `review-quality` và các giai đoạn runner hỗ trợ.

Nếu CLI không có trong PATH, bổ sung vào `.harness/config.json`, giữ nguyên các khóa khác:

```json
{
  "executables": {
    "codex": "C:/path/to/codex.exe",
    "antigravity": "C:/path/to/agy.exe"
  }
}
```

Không dùng đường dẫn máy tác giả. `doctor` chỉ kiểm tra binary/version, không xác nhận đăng nhập, quota hay quyền dùng model. Dùng proposal mode mặc định khi bắt đầu. Claude, Gemini và OpenCode có adapter nhưng không có mức kiểm chứng live tương đương hai agent chính; adapter tùy chỉnh dùng argv, xem [README](../README.md).

Các khóa ngân sách trong config gồm `maxCallsPerRun`, `maxRunMs`, `agentTimeoutMs`, `maxAttempts`. Đây là giới hạn lượt/thời gian/sửa lỗi, không phải giới hạn tiền. Ví dụ bổ sung `"maxCallsPerRun": 8` để một lần chạy có checkpoint sớm; tác vụ chưa xong có thể dừng ở BUDGET_EXHAUSTED. Đừng tăng vô hạn khi sửa không hội tụ.

## 4. Bắt đầu từ ý tưởng hoặc dự án có sẵn

Mở **thư mục sản phẩm** trong Codex hoặc Antigravity; thư mục clone TeImMo là công cụ, không phải dự án sản phẩm. Sau `skills install`, mở chat mới hoặc tải lại skill. Antigravity có `/skills reload`. Menu và cách hiển thị do client quản lý.

| Mục tiêu | Codex | Antigravity | Kết quả cần xem |
|---|---|---|---|
| Thảo luận ý tưởng | `$teimmo-brainstorm` | `/teimmo-brainstorm` | Vấn đề, actor, MVP, câu hỏi, brief |
| Đặc tả | `$teimmo-spec` | `/teimmo-spec` | Yêu cầu đo được, AC, phạm vi |
| Lập kế hoạch | `$teimmo-plan` | `/teimmo-plan` | Thiết kế, task, check, traceability |
| Rà độ phủ | `$teimmo-coverage` | `/teimmo-coverage` | Case thiếu, assertion yếu, rủi ro |
| Triển khai | `$teimmo-build` | `/teimmo-build` | Code, test, vòng sửa, checkpoint |
| Nghiệm thu | `$teimmo-verify` | `/teimmo-verify` | Kết quả thực thi và review |
| Khôi phục ngữ cảnh | `$teimmo-resume` | `/teimmo-resume` | Mục tiêu, stage, route, quyết định mở |
| Thay đổi tiếp theo | `$teimmo-change` | `/teimmo-change` | Revision mới và hồi quy kế thừa |

Ví dụ gửi trong chat:

> $teimmo-brainstorm Tôi mới có ý tưởng công cụ đặt phòng họp. Hãy cùng tôi xác định người dùng, vấn đề, MVP, quy tắc trùng lịch, quyền hủy và những quyết định còn thiếu. Chưa triển khai khi nghiệp vụ chưa rõ.

Với dự án có sẵn, yêu cầu agent đọc code, hướng dẫn repo, cách build/test và dữ liệu liên quan trước khi chọn thay đổi. Chụp hoặc commit công việc hiện có theo quy trình của bạn trước khi để agent chỉnh sửa; đừng dùng TeImMo để ghi đè công việc chưa hiểu rõ.

Agent phải phân biệt fact có nguồn, quyết định đề xuất và quyết định đã xác nhận. Những câu như “hủy lịch của người khác có được không?” cần câu trả lời thật của bạn. Không coi im lặng là đồng ý. Quy ước kỹ thuật nhỏ có thể đề xuất; chính sách nghiệp vụ ảnh hưởng kết quả không được tự chốt để vượt gate.

## 5. Quy trình từ yêu cầu đến nghiệm thu

Có thể điều phối qua skill hoặc trực tiếp qua CLI. `run` tiến đến ranh giới cần quyết định/phê duyệt; không bảo đảm một lệnh sẽ đi hết mọi bước.

```powershell
node $teimmoCli run
node $teimmoCli status
node $teimmoCli discuss "Câu trả lời thực tế cho những câu hỏi đang chờ"
node $teimmoCli run
```

Chỉ dùng `discuss` khi còn ở discussion. Khi đạt WAITING_APPROVAL, kiểm tra:

| Giai đoạn | Artifact chính | Điều cần xác nhận |
|---|---|---|
| Discussion | `harness-spec/brief.md`, `conversation.md`, `domain.json` | Mục tiêu, quyết định và câu hỏi đúng lời người dùng |
| Requirements | `requirements.md` | AC đo được; có lỗi, biên và quyền phù hợp |
| Design | `design.md` | Module, interface, dữ liệu và lỗi có hợp đồng rõ |
| Tasks | `tasks.md`, `checks.json`, `traceability.json` | Mỗi task có file/check/dependency; assertion thật |
| Analysis | `analysis.md`, kết quả analyze/domain check | Mapping hợp lệ, không còn câu hỏi chặn |
| Approval | Receipt và baseline trong `.harness` | Đúng bản kế hoạch/test đã được duyệt |
| Implementation/repair | Code và `.harness/calls`, `.harness/logs` | Kết quả thực thi, lỗi và sửa trong phạm vi |
| Reviews/acceptance | State/report và findings | Hai review đạt, evidence còn khớp nguồn |

```powershell
node $teimmoCli analyze
node $teimmoCli domain check
# Sau khi đã đọc và đồng ý với chính bộ kế hoạch/test này:
node $teimmoCli approve
node $teimmoCli run
node $teimmoCli status
```

Baseline có thể thất bại vì chưa có sản phẩm. Sau approval, test/spec gốc bị đóng băng; agent triển khai trong phạm vi task. Test lỗi đi vào vòng sửa có giới hạn; test đạt đi qua review spec và quality. Regression mới có thể bổ sung theo giao thức runner, không sửa assertion cũ để có PASS.

Nếu đã viết trọn bộ kế hoạch trong chat, dùng `adopt-plan` để kiểm tra/tiếp nhận, rồi `run` qua analysis; vẫn cần phê duyệt. Không dùng nó để bỏ qua review. Với bản đã duyệt cần đổi hợp đồng, xem [replan và recovery](RECOVERY.md).

## 6. Xem rõ tiến độ và kết quả

```powershell
node $teimmoCli status
node $teimmoCli context
node $teimmoCli serve 0
```

`serve 0` in URL loopback và giữ terminal chạy; mở URL đó để xem dashboard, nhấn Ctrl+C để dừng. Dashboard chỉ đọc. Có thể mở `.harness/report.html`; bản file phản ánh lần ghi report gần nhất. Từ 0.7.7, `status` chỉ đọc, không tạo lock hoặc tái tạo report.

| Trạng thái | Cách xử lý |
|---|---|
| WAITING_INPUT / WAITING_APPROVAL | Đọc câu hỏi hoặc duyệt bộ kế hoạch cụ thể |
| RUNNING | Xem stage/log; không chạy thêm writer vào cùng dự án |
| PAUSED | Có thể đổi route rồi tiếp tục |
| BUDGET_EXHAUSTED | Kiểm tra tiến độ, quota và giới hạn trước khi chạy tiếp |
| NO_PROGRESS | Xem lỗi lặp, đổi chiến lược hoặc bổ sung chẩn đoán |
| BLOCKED / NEEDS_REPLAN | Đọc lỗi thật; xử lý môi trường hoặc mở lại kế hoạch |
| STALE | Nguồn/môi trường thay đổi sau evidence; chưa thể dùng kết quả cũ |
| complete + PASS | Hợp đồng hiện tại được nghiệm thu; không đồng nghĩa không còn mọi lỗi |

`recheck` chạy lại test, hai review và có thể gọi repair; nó tiêu quota và có thể sửa code, **không phải thao tác chỉ đọc**. Dùng `status`/`context` khi chỉ muốn biết đang ở đâu.

## 7. Đổi agent/model hoặc chat giữa chừng

```powershell
node $teimmoCli pause
# Đợi runner ghi PAUSED và nhả lock, sau đó:
node $teimmoCli switch antigravity gemini-4-hydrogen-low
node $teimmoCli status
node $teimmoCli run
```

Đổi sang Codex tương tự với `switch codex YOUR_CODEX_MODEL_ID`. Route riêng vẫn được giữ; kiểm tra routing trước khi chạy. Trong chat mới gọi `teimmo-resume` đúng cú pháp client. Ngữ cảnh nằm trong file, không phụ thuộc agent nhớ hội thoại cũ.

Nếu tiến trình chết, kiểm tra owner rồi dùng `recover`. Không tự xóa lock hoặc chỉnh `state.json` để ép PASS. Khi được phép đọc file nhưng không chạy terminal, skill có fallback đọc durable records và phải nói rõ chưa kiểm chứng runtime mới.

## 8. Mở thay đổi sau nghiệm thu

```powershell
node $teimmoCli change "Thêm quy tắc giới hạn thời lượng đặt phòng"
node $teimmoCli run
```

`change` áp dụng trên revision đã nghiệm thu, lưu bản cũ và giữ nghĩa vụ hồi quy. Làm rõ tác động đến quyết định/case trước, rồi lập kế hoạch và duyệt lại. Không bỏ test cũ chỉ vì yêu cầu mới khó triển khai. Việc thay thế/ngừng nghĩa vụ cần phạm vi được cho phép và lý do rõ, xem [evidence và obligations](EVIDENCE-v0.6.md).

## 9. Codex native workspace — tùy chọn

Proposal mode là mặc định cho mọi agent: agent đề xuất, controller kiểm tra và áp dụng file. Native mode hiện chỉ có cho Codex ở implementation/repair; planning/review vẫn dùng proposal. Antigravity skill/menu hoạt động không đồng nghĩa adapter đã có native workspace.

Sau khi kiểm tra CLI/backend trên máy, bổ sung vào config, giữ nguyên khóa khác:

```json
{
  "executionMode": "tasks",
  "codexMode": "workspace",
  "codexWindowsSandbox": "elevated"
}
```

Windows phải chọn backend được CLI hỗ trợ và đã provision. Ví dụ trên không cài sandbox. `executables.codex` giúp cố định đúng CLI; PATH có thể trỏ bản khác desktop. Codex chỉnh snapshot riêng, harness lấy diff thật, chặn thay đổi trái phạm vi rồi chạy lại test ở dự án gốc. Dependency bị ignore không tự đi theo snapshot. Không bật quyền toàn máy để né sandbox lỗi.

Lượt kiểm thử 0.7.7 dùng CLI 0.173.0-alpha.4.1 + elevated trên máy tác giả, không chứng minh mọi phiên bản/máy khác chạy được. Xem [native workspace](CODEX-WORKSPACE.md) trước khi bật. Antigravity native terminal chưa được qualify; dùng proposal adapter hiện có.

## 10. Xử lý vấn đề thường gặp

| Hiện tượng | Kiểm tra / hành động |
|---|---|
| Không thấy skill | Mở đúng gốc sản phẩm, kiểm tra `.agents/skills`, tải lại skill/chat; menu do client quản lý |
| Bridge báo không tìm thấy TeImMo | Chạy lại `skills install` từ CLI clone hiện tại ở gốc sản phẩm; không đoán global path |
| Installer từ chối file skill đã sửa | Giữ bản sửa, đối chiếu và hợp nhất trước; không ép ghi đè |
| CLI không tìm thấy | `doctor`, PATH hoặc `executables`; Antigravity phải là `agy` |
| 401 / not logged in / hết quota | Đăng nhập hoặc chờ quota ở provider; không tăng repair budget để chữa xác thực |
| Invalid model | Xem model ID thật và quyền tài khoản; không dùng tên viết tắt |
| Domain gate chặn | Đọc gap: nguồn quyết định, câu hỏi, dimension, case→AC→check; không đánh dấu covered giả |
| Frozen dependency thiếu | Bổ sung helper/fixture vào kế hoạch khi được phép, replan đúng quy trình |
| Native bị chặn | Kiểm tra phiên bản/backend, dùng proposal nếu chưa qualify; không bypass sandbox |
| PASS nhưng code đã đổi | Kết quả phải còn khớp nguồn; chạy `recheck` khi được phép sửa và kiểm chứng |

## 11. Cập nhật, chia sẻ và gỡ bỏ

Giữ clone TeImMo tại đường dẫn ổn định. Trước cập nhật lưu công việc của chính bạn, đọc CHANGELOG và compatibility notes; sau khi lấy phiên bản mới chạy `npm ci`. Nếu đổi vị trí clone hoặc trên máy đồng đội, chạy `skills install` trong từng sản phẩm để relink. Skill tùy chỉnh được bảo vệ khỏi ghi đè.

Chia sẻ `harness-spec` và `.agents/skills` sau khi kiểm tra nội dung; `.harness` chứa log/state có thể chứa dữ liệu riêng và bị ignore. Một Git clone của sản phẩm không tự mang checkpoint local sang máy mới: kế hoạch chưa được duyệt có thể tiếp nhận bằng `adopt-plan`; khôi phục checkpoint cần backup local đáng tin cậy, không tự dựng receipt hoặc trạng thái PASS. Kiểm tra `.harness/.gitignore` vẫn còn khi tạo backup riêng.

Để ngừng dùng, dừng runner/dashboard trước. Giữ backup spec/evidence cần thiết; gỡ đúng tám thư mục `.agents/skills/teimmo-*` đã cài nếu không còn cần, kiểm tra skill tùy chỉnh trước khi xóa. Không xóa code sản phẩm. `.harness` là dữ liệu local của runner; xóa nó sẽ mất checkpoint và bằng chứng, không phải “reset an toàn”.

Cài/cập nhật global là tùy chọn: `npm i -g teimmo` / `npm i -g teimmo@latest`; gỡ bằng `npm uninstall -g teimmo`. Cài riêng dùng `npm i -D teimmo` và `npx teimmo`. Sau cập nhật chạy lại `skills install` trong từng sản phẩm. CLI global không cài skill global. Máy chủ dự án không được cài global trong quy trình kiểm thử phát hành; chỉ cài prefix tạm.

## 12. Giới hạn cần biết

Ngôn ngữ sản phẩm không bị cố định, nhưng cần lệnh test thực thi được và evidence adapter phù hợp. Node có TAP; ngôn ngữ khác có JSON evidence, Python có runner kèm theo. Xem [giao thức test](EVIDENCE-v0.6.md).

Gate xác minh cấu trúc và evidence, không tự chứng minh assertion đúng hay bao phủ hết nghiệp vụ. Test và CLI chạy với quyền tài khoản đang gọi; snapshot không thay OS sandbox. Không dùng kết quả pilot database/HA làm cam kết production. Không có cam kết tối ưu hơn mọi harness hoặc tự hoàn thành mọi dự án.

Mã TeImMo dùng Apache-2.0; cc-sdd giữ MIT và NOTICE. [README](../README.md) giới thiệu tổng quan; [hướng dẫn công bố](RELEASING.md) dành cho maintainer; [CONTRIBUTING](../CONTRIBUTING.md) hướng dẫn đóng góp.
