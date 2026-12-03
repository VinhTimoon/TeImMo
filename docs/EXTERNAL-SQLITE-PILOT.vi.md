# Pilot bên ngoài: Flaskr và SQLite — 03/12/2026

Kết quả: **complete/PASS** với Codex triển khai và Antigravity phân tích, sửa bổ sung test và review. Không cài global, không public.

## Workload

Nguồn: [pallets/flask](https://github.com/pallets/flask/tree/49943b5a94413a530761350f04e896f76e8d620e/examples/tutorial), commit `49943b5a94413a530761350f04e896f76e8d620e`, thư mục `examples/tutorial`. Giữ LICENSE.txt của upstream. Pilot nằm trong thư mục cục bộ bị Git bỏ qua `examples/flaskr-sqlite-pilot`.

Flaskr có application factory, auth, blog, lớp kết nối database, schema và template. Đây là ứng dụng tham chiếu chính thức dùng SQLite trên đĩa, không phải repository sản phẩm lớn đang vận hành. Pilot không truy cập dữ liệu thật hoặc sửa dự án của người dùng.

Thay đổi: thêm module chuẩn hóa tiêu đề và tích hợp vào create/update. Tiêu đề được trim, không trống, tối đa 120 ký tự; body giữ nguyên. Kiểm tra thông báo lỗi, redirect, rollback hành vi invalid update, commit dữ liệu và quyền tác giả.

## Kết quả

- Hai task accepted; sáu check hiện tại/kế thừa đạt, hai review tích hợp đạt.
- Toàn bộ 24 pytest upstream đạt, đối chiếu các file test gốc không thay đổi.
- Sáu ca tích hợp dùng database tạm riêng trên đĩa, mở kết nối độc lập để kiểm tra dữ liệu commit. Có test pure validation và ba ca hồi quy cho nội dung thông báo lỗi/boundary. Các check kế thừa chạy lại một số ca; không cộng chúng thành số hành vi độc lập.
- Codex dùng `gpt-5.6-sol`; Antigravity dùng `gemini-4-carbon-low`. Có chuyển repair từ Codex sang Antigravity ngay trong checkpoint. Tổng cộng 30 lời gọi được ghi nhận trong pilot, gồm lượt thất bại và làm lại kế hoạch.
- Snapshot nguồn và fingerprint môi trường cuối khớp kết quả PASS.

## Lỗi phát hiện và xử lý

1. TeImMo không suy ra được lệnh hồi quy khi unittest chạy theo thư mục và `--pattern`. Đã thêm derivation đổi cả thư mục discover và pattern, giữ helper đóng băng. Test thực thi Python xác nhận file mới thật sự được chạy và wildcard mơ hồ bị từ chối.
2. Codex xác nhận mã đúng nhưng nhiều lần chưa thêm assertion thông báo lỗi. Antigravity chỉ ra thiếu bằng chứng, sau khi đổi agent đã bổ sung hồi quy thành công. Ghi nhận hạn chế này trong đánh giá tự động hóa.
3. Fixture do người điều phối viết dùng `with sqlite3.connect` nhưng không đóng connection; Windows báo file bị giữ khi teardown. Đã mở lại kế hoạch, ghi lý do thay thế fixture và dùng `contextlib.closing`, giữ nguyên assertion nghiệp vụ.
4. Pytest cache có quyền tài khoản sandbox khác tài khoản chạy CLI. Lệnh pilot tắt cacheprovider; test upstream giữ nguyên.
5. Quyền atomic rename và Git ownership khác nhau giữa sandbox/tài khoản chủ. Điều chỉnh quyền checkpoint trong pilot và đặt safe.directory qua môi trường của tiến trình; không thay cấu hình Git global.

## Phạm vi kết luận

Đây là pilot có giám sát: người điều phối viết kế hoạch/test, sửa lỗi fixture và controller khi phát hiện, mở lại kế hoạch rồi phê duyệt. Không phải benchmark tự vận hành bằng phiên bản cố định. Có bằng chứng mới cho Python + SQLite, multi-module và phối hợp hai agent; chưa chứng minh độ ổn định PostgreSQL/MySQL, tải đồng thời, migration, database production hoặc ứng dụng lớn.

Tài liệu nghiệm thu trước đó: [0.7.1](VALIDATION-v0.7.1.md). Bằng chứng máy đầy đủ và log riêng ở `reports/flask-sqlite-pilot.json` và thư mục `.harness` của pilot; không đưa log hội thoại lên GitHub.
