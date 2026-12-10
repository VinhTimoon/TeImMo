# TeImMo — The Immortal Moon

**Từ ý tưởng đến nghiệm thu, giữ được nghiệp vụ và tiến độ khi đổi chat hoặc agent.**

TeImMo là harness chạy local cho Codex và Antigravity: thảo luận ý tưởng, lưu quyết định, lập kế hoạch có test, triển khai theo task, sửa lỗi có giới hạn và theo dõi kết quả. Bản **0.7.8** là beta có giám sát.

Source **0.8.0** đang phát triển, chưa publish npm; có thêm kiểm tra bảo toàn nghiệp vụ, truy xuất context, nhận biết repair không hội tụ và profile rủi ro. Lệnh `@latest` bên dưới dùng bản đã publish, không tự bao gồm các thay đổi đang phát triển.

[npm](https://www.npmjs.com/package/teimmo) · [Hướng dẫn đầy đủ](https://github.com/VinhTimoon/TeImMo/blob/main/docs/USER-GUIDE.vi.md) · [Nghiên cứu và bằng chứng](https://github.com/VinhTimoon/TeImMo/blob/main/docs/RESEARCH.md)

## Bắt đầu bằng một lệnh

Mở terminal **tại folder dự án bạn muốn làm việc**, rồi chạy:

```sh
npx --yes teimmo@latest setup
```

Không cần clone TeImMo hoặc cài global. Cần có **Node.js 22+, npm và Git** trên máy. Nếu folder thuộc một Git repo, hãy chạy tại gốc repo đó.

Lệnh setup sẽ:

- Khởi tạo Git nếu folder chưa thuộc repo nào.
- Tạo workspace discovery, bản đồ thư mục và hồ sơ nghiệp vụ.
- Cài đủ **8 skill** vào `.agents/skills/` và nối bridge với TeImMo.
- Giữ nguyên dữ liệu workflow hiện có khi chạy lại; bảo vệ skill đã tùy chỉnh.

Bạn chưa cần nhập ý tưởng ở terminal. Setup không gọi model, không viết code sản phẩm và không tự phê duyệt kế hoạch. Không cần chạy thêm `new`, `domain init` hoặc `skills install` cho workspace vừa setup.

**Sau đó mở chính folder dự án trong agent và gọi brainstorm.** Nếu agent đã mở workspace trước khi setup, tải lại skill hoặc mở chat mới.

## Ví dụ đầy đủ với Codex

Giả sử bạn muốn làm việc trong `D:\Projects\meeting-room`, folder này đã được tạo. Trong PowerShell:

```powershell
cd D:\Projects\meeting-room
npx --yes teimmo@latest setup
```

1. Mở Codex và chọn workspace `D:\Projects\meeting-room`.
2. Mở chat mới trong workspace đó.
3. Gửi nguyên nội dung sau trong **chat**, không phải PowerShell:

```text
$teimmo-brainstorm

Tôi muốn xây công cụ đặt phòng họp cho nhóm nhỏ, nhưng mới có ý tưởng.
Hãy đọc context TeImMo và bản đồ workspace trước.
Nếu repo đã có code, hãy khảo sát cấu trúc và cách chạy hiện tại.

Hãy cùng tôi làm rõ người dùng, vấn đề, MVP, quy tắc đặt trùng,
quyền hủy lịch và dữ liệu cần lưu. Mỗi lượt ưu tiên tối đa 3 câu hỏi
quan trọng. Ghi quyết định có nguồn vào brief và business record.
Chưa tự chọn chính sách nghiệp vụ hoặc triển khai code.
```

Ví dụ agent hỏi về quyền hủy, hai lịch tiếp giáp và persistence; bạn có thể trả lời trong chat:

```text
Chỉ chủ lịch được hủy. Hai lịch tiếp giáp được phép.
Dữ liệu phải còn sau khi khởi động lại.
MVP chỉ cần API; chưa cần giao diện hay thông báo email.
Hãy ghi các câu trả lời này, rồi chỉ ra những quyết định còn thiếu.
```

Đó là ví dụ câu trả lời, không phải chính sách mặc định của TeImMo. Agent cần lấy quyết định thật của dự án bạn.

Kết quả cần thấy: `harness-spec/brief.md`, hồ sơ `domain.json` có phạm vi/quyết định/câu hỏi, và bản tóm tắt điều đã chốt hoặc còn chặn. Chưa có nghĩa sản phẩm đã được triển khai.

## Ví dụ đầy đủ với Antigravity

Bạn có thể chọn luồng này thay cho Codex. Tại folder sản phẩm trong PowerShell:

```powershell
cd D:\Projects\meeting-room
npx --yes teimmo@latest setup
```

1. Mở **chính folder sản phẩm** trong Antigravity.
2. Mở chat mới; nếu chưa thấy skill, dùng `/skills reload` rồi thử lại.
3. Gửi trong chat:

```text
/teimmo-brainstorm

Tôi muốn xây công cụ đặt phòng họp cho nhóm nhỏ và chưa rõ nghiệp vụ.
Hãy đọc context TeImMo trước; không khởi tạo lại workflow đã có.
Nếu repo đã có code, hãy khảo sát trước khi đề xuất thay đổi.

Hãy cùng tôi xác định MVP, actor, quy tắc trùng lịch, quyền hủy,
trạng thái, trường hợp biên và xử lý hai người đặt cùng lúc.
Mỗi lượt ưu tiên tối đa 3 câu hỏi; lưu quyết định thật và câu hỏi mở
vào brief/business record. Chưa triển khai hoặc chạy loop trong brainstorm.

Khi tôi yêu cầu dùng runner ở bước sau, ưu tiên Antigravity CLI với
model gemini-4-hydrogen-low nếu tài khoản hỗ trợ ID này.
```

Ví dụ trả lời tiếp trong chat:

```text
Nhân viên chỉ được hủy lịch của chính mình.
Hai lịch tiếp giáp được phép; hai yêu cầu chồng lấn phải có tối đa
một yêu cầu thành công. Những quy tắc chưa rõ hãy tiếp tục hỏi tôi,
không tự coi là đã đồng ý.
```

Kết quả cần thấy tương tự Codex: quyết định được ghi lại, câu hỏi còn thiếu được nêu rõ và phạm vi MVP đủ cụ thể để lập kế hoạch. Không cần làm lại setup chỉ vì đổi agent trong cùng workspace.

## Từ brainstorm đến nghiệm thu

Bạn không phải gọi đủ 8 skill theo thứ tự trong mọi lần chat. Chọn skill theo việc cần làm; runner quản lý stage/checkpoint bên dưới.

| Việc cần làm | Codex | Antigravity | Kết quả để xem |
|---|---|---|---|
| Thảo luận ý tưởng | `$teimmo-brainstorm` | `/teimmo-brainstorm` | Brief, phạm vi, quyết định và câu hỏi |
| Làm rõ yêu cầu | `$teimmo-spec` | `/teimmo-spec` | AC đo được, hành vi và trường hợp lỗi |
| Thiết kế và chia task | `$teimmo-plan` | `/teimmo-plan` | Cây module/file, task, test và mapping |
| Rà độ phủ | `$teimmo-coverage` | `/teimmo-coverage` | Case thiếu, assertion yếu, phần chưa chạy |
| Triển khai kế hoạch đã duyệt | `$teimmo-build` | `/teimmo-build` | Code, test, repair loop và review |
| Kiểm chứng nghiệm thu | `$teimmo-verify` | `/teimmo-verify` | Evidence hiện hành và phần còn giới hạn |
| Tiếp tục trong chat mới | `$teimmo-resume` | `/teimmo-resume` | Stage, routing, kết quả và quyết định mở |
| Mở thay đổi sau nghiệm thu | `$teimmo-change` | `/teimmo-change` | Revision mới và nghĩa vụ hồi quy |

Ví dụ sau khi chốt nghiệp vụ, gửi trong Codex; trên Antigravity đổi `$` thành `/`:

```text
$teimmo-plan
Từ các quyết định đã xác nhận, hãy tạo yêu cầu, thiết kế có cây file
và trách nhiệm module, task có phạm vi rõ và acceptance test thật.
Rà độ phủ và báo những gì cần tôi xem trước khi approve.
```

Runner dừng ở `WAITING_APPROVAL`. Đọc kế hoạch và assertion thật trước khi đồng ý. Sau khi được phép cho bộ kế hoạch cụ thể, dùng build để triển khai. Test/review lỗi đi vào vòng sửa có giới hạn; `complete/PASS` chỉ chứng nhận hợp đồng đã khai báo, không bảo đảm không còn mọi lỗi hoặc đã production-ready.

## Xem kết quả nằm ở đâu

Các mục được tạo khi bước tương ứng thực hiện; setup không sinh sẵn code sản phẩm hoặc folder rỗng cho mọi stage.

```text
your-project/
├── .agents/skills/teimmo-*/     # skill cho workspace
├── harness-spec/
│   ├── WORKSPACE.md            # bản đồ stage và đầu ra
│   ├── conversation.md         # ý tưởng/câu trả lời qua runner
│   ├── domain.json             # nghiệp vụ, quyết định, case
│   ├── brief.md                # phạm vi đã làm rõ
│   ├── requirements.md         # tiêu chí nghiệm thu
│   ├── design.md               # cây module và interface
│   ├── tasks.md                # task/dependency/phạm vi
│   ├── checks.json             # lệnh test thực thi
│   └── traceability.json       # liên kết yêu cầu–task–test
└── .harness/                   # local, bị Git ignore
    ├── config.json             # agent/model/ngân sách
    ├── state.json              # checkpoint
    ├── report.html             # kết quả các giai đoạn
    ├── calls/<stage>/          # prompt/response/log theo stage
    └── logs/                   # bằng chứng chạy test
```

Có thể nhờ agent mở `.harness/report.html`, hoặc dùng CLI để xem trạng thái và dashboard:

```sh
npx --yes teimmo@latest status
npx --yes teimmo@latest serve 0
```

`serve 0` in URL local; mở URL đó, Ctrl+C để dừng server. `status`/`context` chỉ đọc; `recheck` có thể gọi model và sửa code.

## Những điều cần biết khi bắt đầu

- Brainstorm dùng agent đang chat. Runner gọi CLI riêng: cần Codex CLI (`codex`) hoặc Antigravity CLI (`agy`) đã đăng nhập và toolchain sản phẩm sẵn sàng. App/IDE không tự bảo đảm CLI đã cài. Runner mặc định dùng Codex; để giao cho Antigravity, yêu cầu agent đặt route bằng `switch antigravity gemini-4-hydrogen-low` qua bridge trước khi chạy. Kiểm tra ID bằng `agy models`; model phải thuộc quyền tài khoản.
- Antigravity có thể hỏi quyền terminal ngay cả trong mode accept-edits. Chỉ xem xét và cấp quyền cho lệnh đúng workspace/phạm vi; đọc context và `domain save` là thao tác metadata, còn `run`/`recheck` có thể gọi model hoặc sửa sản phẩm. Nếu muốn brainstorm nhưng vẫn lưu domain đã validation, nói “chưa chạy loop triển khai”, thay vì cấm mọi lệnh runner. Trong CLI headless, một quyền bị từ chối có thể làm provider trả câu trả lời rỗng: đó không phải brainstorm thành công. Nếu không có quyền validate, agent chỉ lưu draft và phải báo rõ.
- Nếu không thấy skill: kiểm tra đang mở đúng gốc sản phẩm, reload skill/chat và kiểm tra `.agents/skills`. Menu do client quản lý; `@` không phải cú pháp chung của TeImMo.
- Có thể chạy lại `setup` để liên kết lại skill. Khi dùng npx, bridge trỏ vào npm cache; nếu xóa/di chuyển cache, chạy lại setup. Không ghi đè skill tùy chỉnh khi installer báo cần đối chiếu.
- Nghiệp vụ chưa rõ phải hỏi người dùng. Setup không tự duyệt; không sửa state hoặc bỏ assertion để ép PASS. Review/test vẫn cần đánh giá chất lượng.
- Gói npm chỉ gồm core runtime, không có test, research, benchmark, legacy hoặc production dependency. Tài liệu và bộ test phát triển nằm trên GitHub. Không tự deploy hay publish sản phẩm.

## Cách dùng khác và tài liệu

Nếu đã cài global bằng `npm i -g teimmo`, dùng `teimmo setup`. Nếu cài local bằng `npm i -D teimmo`, dùng `npx teimmo setup` sau khi cập nhật lên 0.7.8+. Một workspace chỉ cần setup một lần, không cần setup lại mỗi phiên chat.

- [Hướng dẫn sử dụng chi tiết](https://github.com/VinhTimoon/TeImMo/blob/main/docs/USER-GUIDE.vi.md): routing, ngân sách, native mode, recovery và thay đổi yêu cầu.
- [Nghiên cứu, so sánh và bằng chứng](https://github.com/VinhTimoon/TeImMo/blob/main/docs/RESEARCH.md): toàn bộ phần nghiên cứu tách khỏi README này.
- [Nâng cấp trên nhánh phát triển](https://github.com/VinhTimoon/TeImMo/blob/dev/docs/INTELLIGENCE.vi.md): bảo toàn nghiệp vụ, truy xuất context, chẩn đoán repair, profile rủi ro, feedback và benchmark độc lập. Chưa có benchmark model chứng minh ưu thế định lượng.
- [Planning gọn cho thay đổi nhỏ](https://github.com/VinhTimoon/TeImMo/blob/dev/docs/SMALL-CHANGE.vi.md): `plan-small` cho yêu cầu có AC và phạm vi file rõ, giữ các gate kiểm chứng.
- [Kiểm thử onboarding live](https://github.com/VinhTimoon/TeImMo/blob/main/docs/ONBOARDING-LIVE.vi.md): kết quả Codex, Hydrogen, quyền host và những điểm chưa qualify.
- [Đóng góp](https://github.com/VinhTimoon/TeImMo/blob/main/CONTRIBUTING.md) · [Bảo mật](https://github.com/VinhTimoon/TeImMo/blob/main/SECURITY.md) · [Changelog](https://github.com/VinhTimoon/TeImMo/blob/main/CHANGELOG.md).

Mã nguồn TeImMo dùng [Apache-2.0](LICENSE); giữ [NOTICE](NOTICE). **Beta dùng có giám sát.**
