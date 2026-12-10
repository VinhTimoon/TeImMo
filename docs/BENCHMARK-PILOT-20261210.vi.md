# Benchmark thực tế: TeImMo và Codex gốc — 10/12/2026

Pilot chính: 12 lượt (3 workload × 2 lần × 2 cấu hình), dùng model thật `gpt-5.6-sol`, reasoning `low`, CLI 0.174.0-alpha.17. TeImMo source `9b9bc45034190e873b857fee18c6837fdfc80cf7`, profile `deep`. Đây là benchmark trên workload có kiểm soát với HTTP/SQLite/logic UI thực thi thật; không phải dữ liệu khách hàng hoặc đánh giá production.

Pilot này chưa ghi nhận cải thiện so với agent gốc. Nút thắt quan sát được là workflow TeImMo không đưa sản phẩm đến nghiệm thu trong ngân sách năm phút. Các con số dưới đây phân biệt tỷ lệ hoàn thành, hành vi sản phẩm tại deadline và chi phí của những lần thử không hoàn thành.

## Kết quả chính

| Chỉ số | Codex gốc | TeImMo |
|---|---:|---:|
| Hoàn thành toàn bộ hợp đồng trong ngân sách/phạm vi | 6/6 | 0/6 |
| Nhóm oracle đạt ở sản phẩm cuối lượt | 60/60 | 15/60 |
| Tuyên bố hoàn thành nhưng oracle thất bại | 0/6 lời tuyên bố | Không có lời tuyên bố hoàn thành |
| Thời gian trung bình mỗi lượt, tính cả lượt thất bại | 110.93 giây | 295.29 giây |
| Thời gian trung vị mỗi lượt | 112.31 giây | 295.29 giây |
| Thời gian trung vị của lượt hoàn thành | 112.31 giây | Không có lượt hoàn thành |
| Tổng API-equivalent đã quan sát | $1.6819 | ít nhất $3.2655 |
| API-equivalent/task hoàn thành, gộp cả lượt thất bại | $0.2803 | không tính được |

Chênh lệch tỷ lệ hoàn thành TeImMo − native: **-100.00 điểm phần trăm**. Thời gian trung bình một lần thử của TeImMo thay đổi **166.20%**; đây không phải thời gian để hoàn thành một task nếu lượt đó không hoàn thành. Không ghi nhận kết quả tốt hơn chỉ vì một workflow dừng sớm.

Chi phí quy đổi quan sát được của TeImMo so với native tăng ít nhất 94.16%. Các call bị cắt trước `turn.completed` không có usage cuối; phần chưa báo cáo không được coi là zero. Chi phí tiền thực tế của tài khoản ChatGPT **không quan sát được**, nên không có kết luận về hóa đơn thực trả.

## Từng cặp chạy

| Bài / lần | Native: oracle và hoàn thành | TeImMo: oracle và hoàn thành | Native (giây) | TeImMo (giây) | Stage cuối TeImMo |
|---|---|---|---:|---:|---|
| booking / 1 | 10/10; đạt | 3/10; chưa đạt | 129.82 | 295.29 | tasks |
| sqlite / 1 | 10/10; đạt | 4/10; chưa đạt | 104.73 | 295.27 | analysis |
| ui / 1 | 10/10; đạt | 1/10; chưa đạt | 82.59 | 295.27 | analysis |
| booking / 2 | 10/10; đạt | 3/10; chưa đạt | 123.80 | 295.30 | tasks |
| sqlite / 2 | 10/10; đạt | 3/10; chưa đạt | 118.65 | 295.31 | tasks |
| ui / 2 | 10/10; đạt | 1/10; chưa đạt | 105.97 | 295.29 | tasks |

Các nhóm oracle bao phủ: API đặt phòng (UTC, adjacency/overlap, owner, replay/restart, khóa đặc biệt, file hỏng); SQLite (DDL rollback, version, owner, validation, concurrency giữa tiến trình); module UI (escaping, UTC, owner controls, bất biến dữ liệu, coalescing và retry). UI được kiểm chứng dưới dạng module renderer/action, không phải kiểm thử trực quan browser.

## Ngân sách và tính công bằng

- Cùng source ban đầu theo hash, SPEC, public tests và oracle ẩn cho từng cặp. 6/6 cặp có source hash giống nhau; hash các đầu vào đóng băng được giữ nguyên.
- Cùng máy, executable, model, reasoning và workspace-write sandbox cho thao tác sửa; không subagent, network/package install hay đổi model. Planning/review của TeImMo dùng chế độ chỉ đọc của workflow.
- Trần 300 giây/lượt; driver dừng công việc khoảng giây 295 để lưu kết quả. Tối đa 16 invocation CLI, không đồng nghĩa 16 request API. Cùng trần eligibility $2 API-equivalent/lượt; một call đang chạy có thể vượt mức trước khi báo usage. Token thực dùng được phép khác nhau để đo hiệu quả.
- TeImMo chạy luồng chuẩn `new → domain init → run → approve → run`; không có người đo viết sẵn requirements/design/tasks/checks cho nó. Mọi planning và review nằm trong thời gian đo. Native tự tổ chức việc đọc, sửa, test và tự review từ cùng đề bài.
- Approval do driver thực hiện chỉ khi plan giữ các AC và file scope đã cho phép. Không có người sửa artifact, trả lời thêm nghiệp vụ, cứu provider hoặc tăng thời gian trong các lượt chính.
- Chạy tuần tự, đảo thứ tự cấu hình ở lần lặp thứ hai. Giữ cache tự nhiên và ghi cached tokens; không ép xóa cache. Oracle không được đưa vào context và chỉ chạy sau khi agent dừng.

## Token và chi phí

| Token đã được CLI báo cáo | Native | TeImMo |
|---|---:|---:|
| input_tokens | 952713 | 513852 |
| cached_input_tokens | 885120 | 286976 |
| cache_write_input_tokens | 0 | 0 |
| output_tokens | 30045 | 66253 |
| reasoning_output_tokens | 2863 | 5275 |

Giá tham chiếu khi đăng ký protocol: input $5, cached input $0,50, cache-write 30 phút $6,25 và output $30 trên một triệu token theo [trang model GPT-5.6 Sol](https://developers.openai.com/api/docs/models/gpt-5.6-sol), tra ngày 10/12/2026. Công thức: `(input − cached − cacheWrite)×5 + cached×0,5 + cacheWrite×6,25 + output×30`, chia một triệu. Reasoning là breakdown của output, không cộng hai lần. Đây là mức quy đổi API cố định để so sánh, không phải biểu phí tài khoản ChatGPT hoặc chứng từ thanh toán.

## Phân tích giới hạn và nút thắt

6/6 lượt TeImMo chưa đến implementation/repair trước khi dừng; 6/6 lượt giữ nguyên toàn bộ file sản phẩm theo hash. Nhóm oracle đạt trên source chưa sửa là hành vi có sẵn, không được coi là cải thiện chất lượng do harness. Đặc biệt, kết quả concurrency có thể dao động trên source seed bị lỗi. Pha cuối có trạng thái RUNNING nghĩa là snapshot tại lúc driver thực thi deadline; không có nghĩa tiến trình vẫn tiếp tục sau lượt đo. Thời gian lập kế hoạch, sinh domain/spec/test và đọc thêm context đều được tính. Khi không có lượt thành công, không thể suy ra tiết kiệm thời gian hoặc chi phí trên một task hoàn thành.

Kết quả chỉ mô tả ba workload nhỏ trong ngân sách năm phút và profile deep. Native có thể chạm trần chất lượng của bộ bài; pilot chưa đo large-repo, đổi chat/agent, nhiều revision hồi quy hoặc giá trị bộ nhớ dài hạn. Hai lần lặp của một bài không phải hai dự án độc lập; không dùng số này làm bằng chứng thống kê rằng mọi harness/model tốt hơn hoặc kém hơn.

## Hướng xử lý từ số đo

Ưu tiên giảm thời gian đi từ yêu cầu rõ ràng của một thay đổi brownfield đến lần kiểm thử/sửa đầu tiên: tái sử dụng đặc tả hiện có, giới hạn sinh lại tài liệu, đọc bổ sung có mục tiêu và bảo toàn các gate có ý nghĩa. Đo riêng thời gian lập kế hoạch, output token và thời gian tới implementation trên đúng bộ bài trước khi thêm bước hoặc adapter mới. Không thay đổi harness giữa lượt rồi tính thành kết quả của bản đã đóng băng.

Nếu nghiên cứu giá trị dài hạn, đăng ký một benchmark riêng với ngân sách rộng hơn áp dụng cho cả hai cấu hình và các ca nhiều revision/handoff/regression. Pilot hiện tại không chứng minh rằng chỉ cần tăng thời gian thì TeImMo sẽ đạt hoặc kinh tế hơn. Đợt này không chạy thêm model ngoài phạm vi pilot đã chọn.

## Hiệu chuẩn và tính minh bạch

Một probe CLI/model riêng được dùng để qualify sandbox và usage, API-equivalent $0.0824. Vòng hiệu chuẩn v1 bị dừng sau 4 lượt hoàn tất vì người đo đã đưa một plan nhập không đáp ứng hợp đồng tài liệu/test của TeImMo, làm lệch so sánh. Log và lượt bị ngắt được giữ nguyên; chúng không được trộn vào 12 lượt chính và không được gọi là lỗi chất lượng của TeImMo.

Usage quan sát được của hiệu chuẩn: 6 CLI turn hoàn tất, 1 call chưa có usage cuối, API-equivalent ít nhất $1.0554. Toàn bộ chi phí này là overhead thí nghiệm, không được che trong số đo chính. Hai lỗi bootstrap (import path và ownership Git) được sửa trước các call đo; chỉ thêm safe.directory theo môi trường tiến trình cho fixture, không đổi Git global.

Người dùng yêu cầu tạm dừng sau sáu lượt chính hoàn tất, khi lượt booking / lần 2 / TeImMo đang ở design. Toàn bộ cây tiến trình được dừng, source/checkpoint/log được giữ. Khi người dùng yêu cầu tiếp tục, lượt chưa hoàn tất đó chạy lại từ seed ban đầu với cùng ngân sách; sáu lượt đã hoàn tất giữ nguyên. Usage quan sát của lần bị người dùng ngắt: ít nhất $0.2809 (2 turn hoàn tất, 1 chưa có usage cuối). Phần này được báo riêng, không gán thành lỗi agent hoặc cộng vào thời gian của lượt chạy lại. Khoảng nghỉ không được tính vào thời gian mỗi trial; thay đổi tải dịch vụ/cache giữa hai buổi vẫn là hạn chế của phép đo.

Tổng chi phí API-equivalent quan sát của toàn thí nghiệm, gồm 12 lượt chính, probe, hiệu chuẩn và lần người dùng ngắt: ít nhất $6.3661. Số này cũng là cận dưới khi có call thiếu usage cuối và không phải số tiền thực trả.

## Bằng chứng

Số liệu đã được đối chiếu độc lập bằng Python: đủ 12 lượt, không trùng cặp, source/oracle đồng nhất trong mỗi bài, manifest giữ nguyên, sáu kết quả trước tạm dừng không thay đổi, không vi phạm file scope hoặc eligibility budget. Trung bình/trung vị thời gian và phép quy đổi token khớp với phân tích JavaScript.

- [Dữ liệu tổng hợp có thể chia sẻ](evidence/benchmark-pilot-20261210.json).
- Raw protocol, manifest, output source, oracle results và usage giữ cục bộ tại `.cache/live-benchmark-20261210-v2/`; vòng hiệu chuẩn tại `.cache/live-benchmark-20261210/`. Không đưa raw logs/account context lên Git.

Kiểm tra source/telemetry sau benchmark: 148/148 regression local, 10/10 nhóm dashboard oracle, release source check và package smoke đều đạt. Các kiểm tra này dùng fixture, không cộng vào lượt model thật. Chúng kiểm tra harness/package, không thay thế kết quả benchmark sản phẩm ở trên.
