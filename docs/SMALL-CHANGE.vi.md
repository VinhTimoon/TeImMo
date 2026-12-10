# Planning gọn cho thay đổi nhỏ đã rõ yêu cầu

`plan-small` dành cho một thay đổi có phạm vi rõ trên source hiện có: tối đa năm file sản phẩm, tổng 120 kB, yêu cầu tối đa 16.000 ký tự và có từ một đến tám AC. Lệnh yêu cầu chọn tường minh; không tự hạ profile rủi ro hoặc bỏ gate để chạy nhanh.

Tạo một file JSON cục bộ, ví dụ `.harness/small-request.json`:

```json
{
  "request": "AC-01 Tính tổng đúng và trả 0 cho danh sách rỗng. AC-02 Từ chối giá trị âm bằng exception. Giữ interface total(values), không thêm dependency.",
  "files": ["src/total.mjs"]
}
```

Khi workspace đã `setup`/`new`, chạy:

```sh
teimmo plan-small .harness/small-request.json
teimmo run
```

Planner tạo một thiết kế ngắn, test thực thi, metadata check và hồ sơ domain trong một lượt. Controller giữ nguyên yêu cầu gốc và tạo brief/requirements, một task có ranh giới file và mapping AC–check. Nếu còn quyết định nghiệp vụ hoặc thiếu context, planner phải hỏi/đọc thêm; lượt thêm vẫn tính vào ngân sách. Command không viết code sản phẩm hoặc tự phê duyệt.

Adapter Codex tích hợp dùng output schema có kiểu dữ liệu đầy đủ ở lượt compact planning để giảm retry vì JSON đúng cú pháp nhưng sai field/type. Validator vẫn kiểm tra IDs, continuity và mapping; output schema không chứng minh assertion đủ mạnh hoặc quyết định nghiệp vụ đúng.

Nếu dừng vì câu hỏi, bổ sung câu trả lời thật vào request rồi gọi lại `plan-small` khi chưa có approval; hoặc `replan` để trở về luồng đầy đủ. Không sửa state để ép đi tiếp.

Ở `WAITING_APPROVAL`, đọc assertion và phạm vi trước khi dùng `approve` theo quyền người dùng đã cho. Sau đó `run` thực thi và sửa có giới hạn như bình thường.

## Các gate giữ nguyên

- Không dùng cho source chưa tồn tại, phạm vi lớn hoặc câu hỏi nghiệp vụ đang chặn. Không tự suy đoán business policy.
- Continuity của fact/rule/quyết định, 11 dimension nghiệp vụ và liên kết rule–case–AC–named test vẫn được validate.
- Hợp đồng yêu cầu giữ AC gốc và đúng danh sách file; không cho planner sửa sản phẩm hoặc ghi đè test hiện có.
- Approval đóng băng hợp đồng/test; baseline và test thực thi vẫn bắt buộc. Lint/exit 0 không thay assertion hành vi.
- Implementation/repair chỉ sửa file đã duyệt; test hồi quy trước vẫn được mang theo.
- Hai invocation độc lập `review-spec` và `review-quality` vẫn chạy. Với một task duy nhất, kết quả được dùng lại ở tích hợp chỉ khi source/environment và toàn bộ check set giống snapshot đã review; tích hợp vẫn thực thi test lần nữa. Nếu môi trường/source thay đổi, review phải chạy mới.
- Không tự tăng ngân sách, chọn model khác, deploy hoặc publish.

Luồng bình thường vẫn dùng cho discovery/greenfield, thay đổi nhiều module hoặc chưa rõ nghiệp vụ. `replan` xóa chế độ nhỏ của hợp đồng cũ để người dùng chọn lại phù hợp. Cơ chế gọn này giảm số lượt planning, không chứng minh assertion tự sinh luôn đủ mạnh; benchmark độc lập và review vẫn cần thiết.

## Kết quả đo ngày 10/12/2026

[Pilot chạy lại cùng bài/model/ngân sách](BENCHMARK-SMALL-PLANNING-20261210.vi.md) có đủ 12 lượt. Cả sáu lượt candidate dùng một invocation planning và tới approval, trung bình 84,58 giây. Oracle tăng từ 15/60 lên 54/60 so với TeImMo cũ, nhưng nghiệm thu vẫn 0/6; native mới đạt 6/6. Thời gian trung bình mỗi lần thử giảm 24,74%, gồm cả lượt bị chặn; chưa đo được thời gian hoàn thành thành công của candidate.

Các điểm còn thiếu là fixture/reporter lỗi, assertion mâu thuẫn, metadata đóng băng nhầm file sản phẩm và thời gian review lại sau repair. Trước approval cần đọc assertion và bảo đảm `checks.files` chỉ chứa tài sản kiểm chứng cần đóng băng, không chứa file sản phẩm sẽ sửa. Đây vẫn là cơ chế thử nghiệm trên `dev`; số liệu chưa chứng minh nhanh hơn, rẻ hơn hoặc giao hàng tốt hơn native.
