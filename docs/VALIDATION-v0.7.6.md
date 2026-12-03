# TeImMo 0.7.6 — kiểm chứng P0 cục bộ

Ngày: 2026-12-04. Môi trường: win32/x64, Node v24.18.0. Bản thử nghiệm có giám sát; chưa cài global hoặc public.

| Hạng mục | Kết quả |
|---|---|
| Hồi quy controller | 120/120 PASS |
| Khôi phục ghi/replan/phê duyệt/journal cũ | 11 PASS, gồm 10 trường hợp kill tiến trình |
| Phục hồi planning/giao thức và đóng băng helper | 11 trường hợp PASS |
| Smoke gói cài prefix tạm | PASS; 2 task; provider fixture, không phải live agent |
| Oracle dashboard độc lập | 10/10 PASS |
| Greenfield 0.7.2 cố định | tasks/BLOCKED; 8 cuộc gọi |
| Greenfield 0.7.4 cố định | analysis/BLOCKED; 7 cuộc gọi |
| Greenfield 0.7.5 có hỗ trợ | PASS; 37 cuộc gọi; 2 can thiệp kỹ thuật |
| Phép thử cố ý gây lỗi trên 0.7.5 | BLOCKED khi một test bị treo; không tự sửa |
| Phục hồi cùng lỗi bằng 0.7.6 cố định | PASS; 3 cuộc gọi; oracle 15/15 |
| Greenfield 0.7.6 cố định | complete/PASS; 42 cuộc gọi |
| Oracle sản phẩm độc lập | 15/15 PASS |

Lượt 0.7.6 dùng Codex 18 cuộc gọi và Antigravity 24 cuộc gọi, với 4 task được nghiệm thu và 13 case nghiệp vụ có liên kết cấu trúc. Tổng thời gian trong cuộc gọi agent: 39.2 phút. Có 2 thao tác thông thường hoàn tất, 3 can thiệp kỹ thuật trong lượt, 0 phản hồi tự động bị từ chối, 2 lần quay lại planning, 0 lần đọc thêm context, 9 cuộc gọi sửa sản phẩm và 2 checkpoint ngân sách. Không cộng sửa harness giữa các phiên bản vào số can thiệp của một lượt bất biến; các sửa đó được ghi riêng trong bằng chứng.

Tổng 5 lệnh điều phối thông thường được ghi nhận, gồm 3 lệnh dừng với lỗi/checkpoint; không cộng chúng thêm lần nữa vào số lần sửa/cứu luồng. Có 2 lần lỗi xác thực dịch vụ và 1 lần sửa tay artifact. Thời gian đầu-cuối 53.2 phút bao gồm chờ người giám sát và gián đoạn; không phải benchmark tốc độ thuần của model.

Artifact được thêm bằng tay là `harness-diagnostics.md`, chứa chẩn đoán đã tái hiện về thứ tự listener của Node; agent tự áp dụng sửa vào module sản phẩm. Ba can thiệp gồm retry Antigravity sau lỗi xác thực, retry Codex sau HTTP 401, và cung cấp chẩn đoán khi vòng sửa không hội tụ. Hợp đồng và các assertion gốc giữ nguyên; hai regression mới (`oversized-idempotency` và `protocol-fallback`) do agent bổ sung được chạy cùng bộ tích hợp.

Lỗi mapping performance từng cần sửa tay ở 0.7.5 nay được gate đưa lại vào analysis và agent tự sửa trước approval. Thử nghiệm phục hồi tách biệt có một lần nâng controller từ 0.7.5 lên 0.7.6: sau khi controller mới bắt đầu chạy, Codex sửa sản phẩm từ test FAIL/timeout và hai review xác nhận PASS. Test/đặc tả gốc giữ nguyên, source phục hồi byte-for-byte và oracle lại 15/15. Không diễn giải phép nâng controller này thành thành công của bản 0.7.5.

Archive/manifest của từng lượt được giữ riêng và đã kiểm tra lại toàn bộ. 16 file runtime/runner của mã làm việc trùng byte với bản 0.7.6 chạy benchmark. Archive benchmark có tài liệu trạng thái trước nghiệm thu; README/bằng chứng cuối được cập nhật sau đó. Test đã phê duyệt, nguồn sản phẩm và fingerprint môi trường đều khớp khi xác minh kết quả.

Giới hạn timeout ban đầu: 900000 ms; giới hạn hiệu lực sau các điều chỉnh được ghi nhận: 900000 ms. Lịch sử giữ 0 lỗi timeout. Nếu có can thiệp thì đây là kết quả có hỗ trợ, không phải thành công không can thiệp trong ngân sách ban đầu; vì vậy không suy ra ưu thế định lượng từ số cuộc gọi giữa các phiên bản.

374 thư mục fixture sinh ra đã được dọn; hồ sơ benchmark và mã test hồi quy được giữ lại. Xem [phương pháp và diễn giải](P0-FIXED-BENCHMARK.vi.md), [bằng chứng có cấu trúc](evidence/validation-v0.7.6.json) và [phục hồi crash](RECOVERY.md).

Bản sao chẩn đoán và các workspace package-smoke đã được dọn. Ba prefix cache `release-check-*` cũ do sandbox sở hữu còn lại vì quyền hệ thống/helper khởi tạo bị lỗi; chúng được Git và gói cài loại trừ. Không thay ACL toàn máy để ép xóa cache.

**Mức sử dụng phù hợp:** phát triển cá nhân có người đọc kế hoạch, duyệt hợp đồng và kiểm tra kết quả. Một workload tổng hợp không đủ kết luận chạy tự động mọi dự án hoặc vượt các harness khác. CLI resume probes đã đọc kỹ năng nhưng dùng file fallback; live bridge trong host, menu slash IDE, native sandbox, CI từ xa và đa hệ điều hành vẫn chưa được kiểm chứng đầy đủ. Dependency test được dựng động vẫn cần rà soát. Các pilot PostgreSQL/HA trước là bằng chứng riêng, không phải nội dung của lượt JSON greenfield này.
