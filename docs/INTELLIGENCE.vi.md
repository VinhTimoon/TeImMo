# Nâng cấp context, nghiệp vụ và vòng phản hồi

Các cơ chế này được phát triển trên `dev`. Chỉ tích hợp vào `main` sau khi review diff và các kiểm tra tương ứng đạt. Không tự publish npm. Các kết quả fixture kiểm tra controller; chưa chứng minh agent nhanh hơn hoặc thành công hơn trên dự án thực tế.

Kết quả local và giới hạn được ghi tại [validation 0.8.0](VALIDATION-v0.8.md).

[Pilot model thật 10/12/2026](BENCHMARK-PILOT-20261210.vi.md) đã chạy đủ 12 lượt. Trong ngân sách năm phút với profile deep, native đạt 6/6 và TeImMo đạt 0/6 do dừng trong planning. Đây là kết quả âm cần dùng để giảm overhead, chưa chứng minh lợi ích về chất lượng, thời gian hoặc chi phí của các cơ chế mới.

[Đo lại với planning gọn](BENCHMARK-SMALL-PLANNING-20261210.vi.md) cũng đủ 12 lượt trên cùng bài, model và ngân sách: sáu candidate qua planning, oracle 54/60, nhưng nghiệm thu vẫn 0/6 so với native mới 6/6. Thời gian mỗi lần thử giảm 24,74% so với TeImMo cũ; lỗi test/metadata và review lại còn chặn giao hàng. Không coi việc dừng sớm là hoàn thành nhanh và chưa có bằng chứng tiết kiệm chi phí.

## 1. Giữ ý nghĩa nghiệp vụ qua các lượt

`domain save` và các response planning kiểm tra hồ sơ mới so với hồ sơ đang lưu trước khi ghi. Chúng chặn việc xóa hoặc sửa fact, rule, actor, quyết định đã confirmed, nội dung case và câu hỏi cũ; giữ scope/vocabulary đã ghi nhận. Case có thể bổ sung dimension và cập nhật mapping AC/check. Quyết định proposed có thể được làm rõ; câu hỏi chưa trả lời có thể nhận câu trả lời có nguồn.

Ví dụ F-02 cũ là “Có hai phòng”, F-02 mới là “Đặt qua chat”: JSON vẫn hợp lệ nhưng bị chặn vì thay đổi nghĩa của ID. Thêm F-03 là cách ghi fact mới.

```sh
teimmo domain diff .harness/domain-candidate.json
teimmo domain save .harness/domain-candidate.json
```

Với thay đổi chủ đích đã được người dùng cho phép, đọc diff và đối chiếu ảnh hưởng rồi dùng:

```sh
teimmo domain reconcile .harness/domain-candidate.json "Người dùng xác nhận thêm phòng thứ ba; cập nhật case sức chứa tương ứng"
```

Lệnh lưu receipt với before/after hash, lý do và các trường thay đổi tại `.harness/domain-reconciliations/`. Không được tự gọi reconcile chỉ để vượt gate. Domain đã đóng băng vẫn cần `replan`/`change` phù hợp trước khi sửa. Receipt là hành động CLI có audit, không xác thực danh tính người dùng.

Đây là phát hiện thay đổi bảo thủ bằng trường dữ liệu và nội dung, không phải bộ suy luận ngữ nghĩa tự do. Paraphrase nội dung cũ cũng có thể cần reconcile. Hệ thống chưa chứng minh nguồn trích dẫn là đúng hoặc phát hiện mọi mâu thuẫn giữa các câu mới.

## 2. Context theo dependency và lỗi hiện tại

Context tự ưu tiên file task/test, static import tương đối và dependency tối đa hai hop/80 file. Nội dung finding và tên test đang fail tạo query cho tìm kiếm lexical. Khi file bị cắt, đoạn có từ liên quan được ưu tiên; manifest ghi đường dẫn, hash, dòng đầu/cuối và lý do chọn/bỏ.

```sh
teimmo search "recoverLease owner cancellation"
teimmo source src/service.mjs 120 80
teimmo context-manifest src/service.mjs
```

Root instructions luôn có hiệu lực; instruction của module được ưu tiên trong phạm vi focus/dependency liên quan. Dependency là gợi ý import tĩnh, chưa phải AST hoặc graph đầy đủ. Dynamic import, plugin và dependency được tạo lúc chạy vẫn cần agent kiểm tra thêm. Lexical search quét nội dung với ngân sách 8 MiB; ngân sách context tính bằng ký tự, không phải token.

## 3. Phát hiện repair không hội tụ

Runner giữ chữ ký tập check/test fail, lỗi thực thi và finding review theo task. Lặp lại cùng lỗi dù source hash đổi sẽ tăng bộ đếm stall. Vòng dao động A → B → A cũng được nhận ra trong cửa sổ tám quan sát. Sau hai lần lặp không tiến triển, runner dừng `NO_PROGRESS` trong ngân sách hiện có.

Context sửa lỗi yêu cầu tái hiện tối thiểu, giả thuyết nguyên nhân mới và kiểm tra dependency còn thiếu. Đổi routing tường minh cho một chiến lược mới sẽ xóa cửa sổ cũ. Không tự tăng ngân sách hoặc thay model có chi phí khác.

Có thể cấu hình trước route sửa lỗi được phép trong `.harness/config.json`, ví dụ `"repairEscalation":[{"afterStalls":1,"agent":"codex","model":"MODEL_DA_DUOC_PHEP"}]`. Runner chỉ dùng route đã khai báo sau stall; mặc định không có fallback tự chọn model. Việc chuyển route này không xóa stall, tăng ngân sách hoặc bỏ kiểm tra quyền của host. Lỗi provider/auth/permission vẫn dừng theo chính sách cũ.

Chữ ký chưa đo được mọi bước tiến bên trong một test lớn. Nên chia test thành các hành vi có tên rõ để giảm nhầm lẫn. `context` hiển thị `repairProgress` để người dùng kiểm tra.

## 4. Profile theo rủi ro

```sh
teimmo profile auto
teimmo profile quick
teimmo profile standard
teimmo profile deep
```

Chọn profile trong planning. Workspace mới dùng `auto`; workspace cũ không khai báo giữ `standard`. `auto` chọn quick cho kế hoạch nhỏ có ranh giới rõ; thay đổi có permission, state, concurrency, retry, integration, data, performance hoặc compatibility, hay nhiều module/task, được nâng lên deep. Yêu cầu quick cũng không hạ độ sâu của thay đổi có rủi ro đã khai báo. Profile được ghi khi approve; đổi độ sâu sau đó cần replan.

Profile điều chỉnh ngân sách context và chỉ dẫn độ sâu lập kế hoạch/review. Cả ba mức vẫn giữ phê duyệt, hợp đồng, nghĩa vụ hồi quy và hai review; không có đường bỏ test để chạy nhanh. Profile deep không tự chứng nhận rằng đã kiểm tra mọi rủi ro.

## 5. Phản hồi thành bài đánh giá đề xuất

Các lỗi và lần nghiệm thu được lưu cục bộ, có giới hạn, trong `.harness/learning.json`. Ghi chú được người dùng chọn lọc mới có thể được đưa lại vào context theo stage hoặc file liên quan:

```sh
teimmo feedback
teimmo feedback add <episode-id> "Tái hiện quyền hủy trước khi thay cơ chế persistence"
teimmo feedback export
```

`export` chỉ in JSON case đề xuất; chưa có oracle và chưa được tính là eval đạt. Feedback không thay hợp đồng, không tự sửa prompt/runtime, không huấn luyện model và không chuyển dữ liệu sang dự án khác. Benchmark cần tác giả độc lập viết oracle kiểm tra kết quả mong muốn của case.

## 6. Benchmark có oracle tách khỏi agent

Runner nằm ở source repository, không bundle trong npm core:

```sh
npm run benchmark -- path/to/protocol.json reports/agent-benchmark.json
```

Protocol tối thiểu:

```json
{
  "version": 1,
  "repetitions": 3,
  "timeoutMs": 900000,
  "configurations": [
    {
      "id": "native",
      "argv": ["codex", "exec", "--sandbox", "workspace-write", "{prompt}"],
      "metadata": {"model": "ghi rõ model", "cliVersion": "ghi rõ bản CLI"}
    },
    {
      "id": "teimmo",
      "argv": ["{node}", "/absolute/path/to/authorized-adapter.mjs", "{workspace}", "{promptFile}"],
      "metadata": {"model": "cùng model baseline", "harnessCommit": "ghi rõ SHA"}
    }
  ],
  "tasks": [
    {
      "id": "cancel-permission",
      "project": "../fixtures/booking",
      "prompt": "Chỉ chủ lịch được hủy; bổ sung hành vi và bảo toàn các quy tắc cũ.",
      "oracle": {
        "argv": ["{node}", "/absolute/path/to/oracles/cancel.mjs", "{workspace}"],
        "files": ["../oracles/cancel.mjs"],
        "tests": ["owner-can-cancel", "other-member-cannot-cancel"]
      }
    }
  ]
}
```

Đường dẫn project và oracle.files tương đối với protocol; argv chạy trực tiếp, không qua shell. Dùng `{node}`, `{workspace}`, `{promptFile}`, `{prompt}`, `{task}` cho các vị trí được thay thế. Adapter TeImMo là driver do người đo chuẩn bị, cần khai báo đầy đủ model, quyền host, ngân sách và cách xử lý câu hỏi/phê duyệt. Runner không tự duyệt nghiệp vụ thay người dùng.

Mỗi trial nhận một bản source độc lập, cùng hash đầu vào. Oracle và helper phải nằm ngoài project, không được chép vào context. Oracle xuất JSON evidence có named test IDs; agent output hoặc test do agent viết không được dùng thay oracle. Hash oracle được đối chiếu trước/sau chạy. Cần khai báo mọi helper; runner không bảo vệ khỏi một tiến trình độc hại có cùng quyền hệ điều hành. Cấu hình sandbox thực tế ở host.

Agent/adapter có thể xuất một dòng `{"teimmoBenchmark":1,"claimedComplete":true}`. Với TeImMo, trạng thái complete/PASS cũng được xem là lời tuyên bố. Runner giữ các lượt thất bại, luân phiên thứ tự configuration qua repetition, lưu log và snapshot trial, ghi acceptance và false acceptance bằng tử số/mẫu số. Oracle không chạy được hoặc thiếu evidence được ghi blocked/unverified và không dùng làm nhãn sản phẩm sai. False acceptance rate dùng các lời tuyên bố có kết quả oracle đánh giá được làm mẫu số. Chi phí/token/phút can thiệp chưa đo được được ghi null; exit 0 không tự được coi là đã hoàn thành.

Ma trận nghiên cứu tiếp theo nên có ít nhất 12 workload độc lập: greenfield, utility, brownfield, API/DB, UI/API, regression nhiều revision, context lớn, diagnosis, handoff, recovery, acceptance đối kháng và onboarding. Lặp ba lần với cùng model/ngân sách. Pilot ba workload × hai lần đã có kết quả riêng; chưa phải ma trận lớn này. Bộ fixture chỉ nghiệm thu cơ chế runner.
