# Bắt đầu với TeImMo — The Immortal Moon

**Quick start từ 0.7.8:** chạy `teimmo setup` trong thư mục dự án; hoặc `npx --yes teimmo@latest setup` để không cài global. Mở workspace trong agent, reload skill/chat rồi gọi `$teimmo-brainstorm` hoặc `/teimmo-brainstorm`. Một lệnh thay cho chuỗi new + domain init + skills install; có thể để ý tưởng sang lúc chat và chạy lại setup không reset workflow.

TeImMo giúp giữ mạch nghiệp vụ và bằng chứng xuyên suốt từ ý tưởng đến nghiệm thu, kể cả khi đổi chat hoặc đổi agent. Phiên bản 0.7.7 là beta có giám sát. Xem [hướng dẫn đầy đủ từng bước](USER-GUIDE.vi.md), [benchmark từ ý tưởng mới](P0-FIXED-BENCHMARK.vi.md) và [kết quả skill/native mới nhất](VALIDATION-v0.7.7.md).

Bản 0.6 yêu cầu test có tên và kết quả thực thi có cấu trúc. Lệnh chỉ trả exit code 0 không đủ chứng minh nghiệp vụ. Dự án mới chạy từng task có phạm vi file/check rõ; test đã nghiệm thu được giữ qua change; context báo file đã đọc, đọc một phần hoặc bị bỏ. Xem [giao thức và cách nâng cấp dự án cũ](EVIDENCE-v0.6.md) trước khi chuyển từ 0.5. Bộ kiểm tra này không chứng minh assertion luôn đúng hoặc bao phủ mọi nghiệp vụ.

## 1. Cài từ GitHub

Người dùng có thể cài nhanh từ npm: `npm i -g teimmo`, rồi `teimmo --help`. Dùng `teimmo COMMAND` thay cho `node $teimmoCli COMMAND` trong các bước dưới. Cài local: `npm i -D teimmo`, gọi `npx teimmo`. Các bước clone sau dành cho contributor hoặc người muốn chạy source.

Cần Node.js 22+, npm, Git và CLI agent đã đăng nhập. Antigravity App/IDE không thay thế CLI `agy`. Xem [cài Antigravity chính thức](https://antigravity.google/docs/getting-started). Codex dùng lệnh `codex`.

Clone repository chính thức:

```sh
git clone https://github.com/VinhTimoon/TeImMo.git TeImMo
cd TeImMo
npm ci
npm test
node cli.mjs --help
```

Không cần cài global để bắt đầu.

Bản 0.7 thêm `serve 0` để xem tiến độ trên trình duyệt, lọc task, xem model và test; xem [hướng dẫn dashboard](DASHBOARD.md). `adopt-plan` tiếp nhận bộ đặc tả đã viết trong chat, vẫn phải qua phân tích và phê duyệt. Codex mặc định đề xuất file để harness áp dụng và kiểm thử. Native đã vượt kiểm thử cục bộ với CLI/backend cụ thể ở 0.7.7; vẫn là tùy chọn, xem [giới hạn thực tế](CODEX-WORKSPACE.md). Antigravity hiện dùng proposal adapter.

## 2. Chuẩn bị dự án

PowerShell, bắt đầu từ thư mục clone TeImMo:

```powershell
$teimmoCli = (Resolve-Path .\cli.mjs).Path
New-Item -ItemType Directory -Force D:\Projects\my-app | Out-Null
Set-Location D:\Projects\my-app
git init
node $teimmoCli new "Tôi muốn xây ứng dụng đặt phòng họp cho công ty"
node $teimmoCli domain init
node $teimmoCli skills install
node $teimmoCli doctor
```

Với dự án có sẵn, chuyển đến đúng gốc Git thay vì tạo thư mục mới. Không chạy `new` lần nữa cho dự án đã khởi tạo. Bộ skill cài riêng vào `.agents/skills` của dự án. `domain init` bật cổng nghiệp vụ; dự án cũ không có domain vẫn chạy được nhưng không có cổng này.

Mở chính thư mục dự án trong ứng dụng, tải lại skill hoặc mở chat mới. Nếu chưa thấy menu, kiểm tra đường dẫn và yêu cầu agent đọc `.agents/skills/teimmo-brainstorm/SKILL.md`.

## 3. Dùng ngay trong chat

| Việc cần làm | Codex | Antigravity |
|---|---|---|
| Bàn ý tưởng và nghiệp vụ | `$teimmo-brainstorm` | `/teimmo-brainstorm` |
| Viết yêu cầu | `$teimmo-spec` | `/teimmo-spec` |
| Thiết kế, chia task, tạo test | `$teimmo-plan` | `/teimmo-plan` |
| Tìm case/assertion còn thiếu | `$teimmo-coverage` | `/teimmo-coverage` |
| Triển khai và sửa lỗi theo loop | `$teimmo-build` | `/teimmo-build` |
| Kiểm chứng nghiệm thu | `$teimmo-verify` | `/teimmo-verify` |
| Tiếp tục ở chat/agent mới | `$teimmo-resume` | `/teimmo-resume` |
| Mở thay đổi tiếp theo | `$teimmo-change` | `/teimmo-change` |

Ví dụ: `$teimmo-brainstorm Tôi chỉ mới có ý tưởng. Hãy giúp tôi xác định người dùng, vấn đề, MVP và những quy tắc cần làm rõ trước.`

Không coi `@` là cú pháp chung. Menu do ứng dụng quản lý, TeImMo cung cấp skill theo thư mục chuẩn. Bộ legacy cc-sdd dùng `kiro-*` và `.kiro`; nó là luồng khác, không phải tên gọi thay thế cho `teimmo-*`.

## 4. Nghiệp vụ được giữ ở đâu?

Agent đọc lại `context` trước khi tiếp tục, ghi thông tin vào `harness-spec/domain.json`:

- Mục tiêu, actor, phạm vi trong/ngoài MVP và thuật ngữ.
- Fact có nguồn, quyết định proposed/confirmed, câu hỏi còn mở.
- Quy tắc nghiệp vụ, case Given/When/Then, liên kết tới AC và test.
- Happy path, lỗi, biên, quyền, trạng thái, đồng thời, retry, tích hợp, dữ liệu, hiệu năng và tương thích. Mục không áp dụng cần lý do.

Ví dụ đặt phòng: nhân viên được hủy lịch của ai, có hủy sau giờ bắt đầu được không, hai người đặt cùng lúc xử lý thế nào, hai khung giờ tiếp giáp có bị coi là chồng lấn không. Agent phải hỏi điều chưa biết, không tự chốt chính sách để tiến sang code.

Bạn không cần tự gõ toàn bộ JSON. Skill hướng dẫn agent tạo bản nháp, lưu bằng `domain save` và kiểm tra. Sau khi kế hoạch sinh AC/check IDs, agent nối các case vào chúng. Một mapping đúng chỉ chứng minh liên kết hợp lệ; `coverage` còn phải đọc assertion thật.

## 5. Chọn agent cho runner

Chat có thể chạy trong Codex nhưng giao review cho Antigravity. Runner gọi CLI riêng nên có thể phát sinh lượt model/quota ngoài lượt chat.

```powershell
node $teimmoCli switch codex MODEL_ID
node $teimmoCli route review antigravity MODEL_ID
```

Thay `MODEL_ID` bằng model tài khoản dùng được; `agy models` liệt kê model Antigravity. `doctor` chỉ xác minh binary/version. CLI ngoài PATH cấu hình bằng khóa `executables` trong `.harness/config.json`, ví dụ `"antigravity": "C:/duong-dan/agy.exe"`. Giữ các khóa config khác.

Bản CLI nằm ở cache máy tác giả không có trong GitHub; người mới cần cài CLI của mình. Không chép token vào repo.

## 6. Duyệt, chạy và xem kết quả

Kế hoạch dừng ở WAITING_APPROVAL. Xem yêu cầu, case, thiết kế, task, nội dung test và lệnh chạy. Cổng domain phải hết các vấn đề chặn.

```powershell
node $teimmoCli analyze
node $teimmoCli domain check
node $teimmoCli approve
node $teimmoCli run
node $teimmoCli status
```

Mở `.harness/report.html` để xem từng giai đoạn, routing, business gaps và log. Baseline có thể trượt vì chưa có sản phẩm. Test lỗi sẽ được chuyển vào bước sửa; test đạt mới qua review spec và quality. PASS phải khớp snapshot nguồn hiện tại. `recheck` chạy lại và có thể sửa code, không phải lệnh chỉ đọc.

Đổi chat: gọi `teimmo-resume`. Đổi agent lúc đang chạy: `pause`, đợi PAUSED, `switch`, rồi `run`. `switch` không xóa route riêng; dùng `route review default` để bỏ override. Không xóa lock thủ công; `recover` chỉ xử lý owner đã chết.

## 7. Cập nhật và cài global sau pilot

Giữ clone ở vị trí ổn định. Bridge skill đọc vị trí clone từ `.harness/skills.json` cục bộ, tệp này được Git ignore. Nếu di chuyển clone hoặc thành viên khác clone repo, chạy `skills install` từ bản của máy mình trong từng dự án. Installer không ghi đè skill đã sửa riêng.

Cài global chỉ sau khi đã đánh giá pilot, chạy từ clone:

```sh
npm install --global teimmo
teimmo --help
```

Lệnh `sddh` cũ vẫn dùng được. Global CLI không đồng nghĩa với skill global. Phiên làm việc tạo bản này chưa cài global và chưa công bố GitHub. Xem [README](../README.md) về giới hạn, cập nhật, đóng gói và tình trạng license trước khi phát hành.

## Kết quả kiểm thử 0.7.1

Codex proposal mode đã hoàn thành pilot nhiều module và vòng tự sửa lỗi cố ý đến PASS; xem [báo cáo 0.7.1](VALIDATION-v0.7.1.md). Khi yêu cầu hồi quy sai gây BLOCKED, xem [quy trình phục hồi](RECOVERY.md). Đây là cơ sở dùng cá nhân có giám sát; native Codex còn cần kiểm thử riêng; bằng chứng Antigravity mới nằm trong các pilot SQLite/PostgreSQL và báo cáo0.7.2.

## Kiểm thử 0.7.2

Check dài hiển thị RUNNING trước khi thực thi; xem [nghiệm thu 0.7.2](VALIDATION-v0.7.2.md) và [giới hạn HA/soak](AUTOMATIC-HA-PILOT.vi.md). Các kết quả pilot không tự cấu hình HA cho dự án của bạn.
