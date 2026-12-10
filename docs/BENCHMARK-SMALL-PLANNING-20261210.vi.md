# Đo lại planning gọn — 10/12/2026

Thay đổi được đo: `plan-small` trên source commit `0ba8961ca6f6ebe497740fe33e9e32be84c2d8bc`. Luồng gộp clarification/design/test planning cho một thay đổi đã có AC và phạm vi file rõ; controller tạo tài liệu lặp lại và một task bị giới hạn phạm vi. Test tích hợp vẫn chạy lại; hai review được tái sử dụng khi snapshot/check set đã review không đổi.

Pilot chạy mới đủ **12 lượt** (3 bài × 2 lần × native/candidate), dùng `gpt-5.6-sol`, reasoning `low`, Codex CLI 0.174.0-alpha.17. Cùng source/test/oracle theo hash với [pilot trước](BENCHMARK-PILOT-20261210.vi.md), cùng profile rủi ro `deep`, thời gian tối đa 300 giây (driver dừng công việc ở 295), trần 16 CLI invocation và eligibility 2 USD API-equivalent. Native cũng chạy lại làm đối chứng cùng đợt; không sửa source, model, ngân sách hay cứu artifact trong các lượt đo.

## Kết quả

| Chỉ số | TeImMo cũ | TeImMo planning gọn | Native cùng đợt mới |
|---|---:|---:|---:|
| Lượt đạt nghiệm thu trong ngân sách/phạm vi | 0/6 | 0/6 | 6/6 |
| Nhóm oracle đạt tại deadline | 15/60 | 54/60 | 60/60 |
| Thời gian trung bình mỗi lần thử, gồm thất bại | 295.29 giây | 222.24 giây | 124.62 giây |
| Trung vị thời gian của lượt hoàn thành | N/A | N/A | 119.18 giây |
| Tổng chi phí quy đổi API quan sát | ≥3.2655 USD | ≥4.3845 USD | 1.8004 USD |
| Tuyên bố hoàn thành nhưng oracle thất bại | Không có lời tuyên bố | Không có lời tuyên bố | 0/6 lời tuyên bố |

So với TeImMo cũ, tỷ lệ hoàn thành thay đổi **0.00 điểm phần trăm**; thời gian trung bình một lần thử giảm **24.74%**. Cần phân biệt thời gian một lần thử với thời gian hoàn thành: một lượt bị chặn sớm không được coi là hoàn thành nhanh. Chi phí cũ và/hoặc candidate còn call thiếu usage cuối; chỉ báo số đã quan sát, chưa thể tính một tỷ lệ tiết kiệm chính xác.

So với native cùng đợt, tỷ lệ hoàn thành chênh **-100.00 điểm phần trăm**; thời gian trung bình một lần thử chênh **78.33%**. Chi phí candidate ít nhất **2.44 lần** native mới: candidate còn usage chưa báo, native có usage đầy đủ. Không suy ra harness hơn agent gốc nếu chỉ cải thiện so với chính phiên bản cũ.

## Từng cặp

| Bài / lần | Native: kết quả và oracle | Candidate: kết quả và oracle | Native (giây) | Candidate (giây) | Pha cuối candidate |
|---|---|---|---:|---:|---|
| booking / 1 | Đạt; 10/10 | Chưa đạt; 10/10 | 155.29 | 271.00 | repair |
| sqlite / 1 | Đạt; 10/10 | Chưa đạt; 10/10 | 115.51 | 218.56 | repair |
| ui / 1 | Đạt; 10/10 | Chưa đạt; 10/10 | 109.08 | 198.10 | repair |
| booking / 2 | Đạt; 10/10 | Chưa đạt; 10/10 | 142.12 | 295.28 | review-spec |
| sqlite / 2 | Đạt; 10/10 | Chưa đạt; 4/10 | 102.86 | 164.28 | implementation |
| ui / 2 | Đạt; 10/10 | Chưa đạt; 10/10 | 122.86 | 186.22 | repair |

Bộ bài gồm HTTP đặt phòng, migration/publication SQLite qua nhiều process, renderer/action UI có escaping, UTC và quyền hủy. UI là module thực thi, không phải visual browser test. Những nhóm oracle đúng sẵn trên source chưa sửa không được gọi là chất lượng mới do harness tạo ra. Số cặp dùng cùng source với pilot cũ: 6/6.

Có 5 lượt candidate qua toàn bộ oracle độc lập nhưng chưa được workflow nghiệm thu (do check/review/deadline hoặc gate khác). Không đổi các lượt này thành PASS: chất lượng sản phẩm tại deadline và kết quả giao hàng qua đầy đủ gate là hai chỉ số riêng. Thời gian planning trung bình tới approval ở các lượt có approval: 84.58 giây.

Cả 6/6 lượt candidate có một invocation planning, approval receipt, yêu cầu gốc giữ nguyên và một task đúng file scope; audit đã đối chiếu các artifact thực tế. Không có trường hợp chuyển sang luồng đầy đủ hoặc tăng ngân sách để lấy PASS.

## Nguyên nhân chưa nghiệm thu

| Bài / lần | Quan sát từ artifact, log và review |
|---|---|
| Booking / 1 | Test sinh ra gán vào property server chỉ có getter; một assertion gửi boxed String qua HTTP JSON rồi kỳ vọng giữ nguyên kiểu object cũng không hợp lệ ở ranh giới transport. |
| SQLite / 1 | Reporter tự sinh đọc lại unittest suite đã tiêu thụ; `_testMethodName` bị truy cập trên `None`. |
| UI / 1 và 2 | Assertion vừa bắt buộc giữ escaped text có `onerror=`, vừa cấm chính chuỗi đó xuất hiện; không phân biệt text đã escape với thuộc tính thực thi trong tag. |
| Booking / 2 | Review chất lượng phát hiện thiếu validation `memberId` khi hủy, ngoài các nhóm oracle hiện có. Agent sửa, thêm regression và chạy check đạt, nhưng review lại chưa xong trước deadline. |
| SQLite / 2 | Planner đặt `db.py` và `service.py` vào `checks.files`, khiến chính file sản phẩm bị đóng băng. Implementation bị chặn bởi bảo vệ hợp đồng; oracle chỉ đạt 4/10. |

Bước tiếp theo cần nghiên cứu là chặn giao nhau giữa file sản phẩm và file check bị đóng băng trước approval; kiểm tra sức khỏe fixture/reporter trước khi khóa test; dùng runner tin cậy và phát hiện assertion mâu thuẫn. Phản hồi yêu cầu replan nên dừng đúng tuyến thay vì lặp sửa sản phẩm. Các hướng này chưa được triển khai/đo trong candidate hiện tại; không bỏ assertion, approval hoặc hai review để tăng tỷ lệ PASS.

## Gate được giữ và kiểm chứng

Hồ sơ domain, continuity, dimension/case/AC/named-test mapping vẫn qua validator. Command chỉ nhận 1..5 file source hiện có và 1..8 AC rõ. Planner không được triển khai sản phẩm hoặc ghi đè test hiện có. Contract giữ nguyên request gốc và file scope; approval riêng đóng băng hợp đồng/test trước khi chạy. Baseline, các check thực thi, hai invocation review-spec/review-quality, nguồn và môi trường của evidence vẫn bắt buộc.

Kiểm thử fixture đã bao phủ câu hỏi còn thiếu, mapping thiếu, drift fact, đề xuất sửa ngoài phạm vi, sửa test đóng băng, review từ chối và môi trường đổi giữa review/tích hợp. Môi trường đổi buộc chạy lại cả hai review. Số lượt candidate đạt và được audit lại approval, hash contract/test, domain gate, actual check results cùng hai review đồng ý: 0.

## Kiểm tra controller và gói

Trên cùng source commit được đo: regression controller **155/155 PASS**, không skip, trước đợt đo; sau đợt đo, dashboard oracle **10/10 PASS** và packed CLI cài đặt offline/fixture delivery **PASS**. Không chạy các kiểm tra này song song với lượt model được đo. Đây là bằng chứng controller/package; không chuyển kết quả live-model bị chặn thành nghiệm thu. Chưa xác minh remote CI cho head này; thay đổi tiếp tục ở `dev`, chưa merge `main` hoặc publish npm.

## Token và chi phí

| Token đã báo cáo | TeImMo cũ | Candidate | Native mới |
|---|---:|---:|---:|
| input_tokens | 513852 | 1635197 | 969827 |
| cached_input_tokens | 286976 | 1240960 | 894080 |
| cache_write_input_tokens | 0 | 0 | 0 |
| output_tokens | 66253 | 59762 | 32486 |
| reasoning_output_tokens | 5275 | 9039 | 3117 |

Giữ cùng giá tham chiếu đã đăng ký ở pilot trước từ [trang model GPT-5.6 Sol](https://developers.openai.com/api/docs/models/gpt-5.6-sol): input 5, cached input 0,5, cache-write 30 phút 6,25 và output 30 USD trên một triệu token. Công thức `(input-cached-cacheWrite)*5 + cached*0.5 + cacheWrite*6.25 + output*30`, chia một triệu; reasoning nằm trong output, không cộng lần nữa. Giá quy đổi cố định giúp so sánh cùng thước đo; tiền thực trả/quota bị trừ của tài khoản ChatGPT không quan sát được. Call thiếu turn.completed có usage chưa đầy đủ, ký hiệu ≥ là cận dưới.

## Giới hạn và bằng chứng

Ba workload do người đo thiết kế, lặp hai lần; chưa phải mẫu thống kê đại diện. Tốc độ dịch vụ và cache có thể thay đổi giữa hai đợt; native mới là đối chứng cùng đợt, không loại được mọi yếu tố nhiễu. Không đo large-repo, handoff hoặc nhiều revision hồi quy. Cùng hạn mức CLI invocation không có nghĩa cùng số request API; cost eligibility chỉ kiểm được các usage đã báo cáo, nên không phải giới hạn cứng cho call đang chạy.

Trước đợt cuối có một candidate phát triển a2bded6 bị dừng vì schema domain sai kiểu qua nhiều retry. Giữ nguyên 2 kết quả hoàn tất và lượt dở; không thay kết quả xấu bằng lần chạy tốt của cùng source. Đợt cuối có commit/protocol mới và chạy lại cả native. Usage quan sát của candidate phát triển: ≥0.7041 USD API-equivalent; probe output-schema riêng: 0.0887 USD. Hai phần này không trộn vào bảng 12 lượt của commit cuối. Tổng quan sát của công việc tối ưu/đo lại, gồm đợt phát triển bị lỗi và probe: ≥6.9777 USD API-equivalent, không phải hóa đơn thực trả.

Raw protocol, manifest, oracle, sản phẩm và usage của đợt cuối giữ tại `.cache/live-benchmark-small-schema-20261210/`; candidate phát triển bị lỗi ở `.cache/live-benchmark-small-20261210/`. Không đưa raw account/session log vào Git. [Dữ liệu tổng hợp](evidence/benchmark-small-planning-20261210.json) giữ mọi lượt thành công/thất bại, so sánh trước/sau và kết quả audit; không xóa lượt lỗi hoặc nới ngân sách giữa chừng.
