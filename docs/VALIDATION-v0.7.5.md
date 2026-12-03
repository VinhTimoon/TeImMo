# TeImMo 0.7.5 — kiểm chứng P0 cục bộ

Ngày: 2026-12-03. Môi trường: win32/x64, Node v24.18.0. Bản thử nghiệm có giám sát; chưa cài global hoặc public.

| Hạng mục | Kết quả |
|---|---|
| Hồi quy controller | 115/115 PASS |
| Khôi phục ghi/replan/phê duyệt/journal cũ | 11 PASS, gồm 10 trường hợp kill tiến trình |
| Phục hồi planning/giao thức và đóng băng helper | 6 trường hợp PASS |
| Smoke gói cài prefix tạm | PASS; 2 task; provider fixture, không phải live agent |
| Oracle dashboard độc lập | 10/10 PASS |
| Greenfield 0.7.2 cố định | tasks/BLOCKED; 8 cuộc gọi |
| Greenfield 0.7.4 cố định | analysis/BLOCKED; 7 cuộc gọi |
| Greenfield 0.7.5 cố định | complete/PASS; 37 cuộc gọi |
| Oracle sản phẩm độc lập | 15/15 PASS |

**Phép thử sau nghiệm thu thất bại:** cố ý đổi `Sun` thành `Eclipse` làm các test đỏ và làm check retry/restart bị treo vì chưa đăng ký cleanup trước assertion. Controller 0.7.5 kết thúc verification/BLOCKED, không tự sửa. Kết quả greenfield PASS ở trên được giữ riêng; nó không chứng minh vòng sửa lỗi phục hồi được mọi test hỏng. Phát hiện này là đầu vào sửa P0 cho phiên bản kế tiếp.

**Phục hồi bằng controller 0.7.6:** sau khi nâng controller bất biến và bật chính sách repair timeout, cùng lỗi sản phẩm và cùng test gốc được giữ nguyên; Codex sửa, hai review và toàn bộ check trở lại PASS sau ba cuộc gọi agent. Oracle độc lập lại đạt 15/15. Mã nguồn được phục hồi đúng từng byte về snapshot trước khi gây lỗi. Đây là kết quả của 0.7.6, không ghi nhận thành khả năng tự sửa của 0.7.5.

Lượt 0.7.5 dùng Codex 13 cuộc gọi và Antigravity 24 cuộc gọi, với 7 task được nghiệm thu và 9 case nghiệp vụ có liên kết cấu trúc. Tổng thời gian trong cuộc gọi agent: 30.0 phút. Có 3 thao tác thông thường hoàn tất, 2 can thiệp kỹ thuật trong lượt, 0 phản hồi tự động bị từ chối, 1 lần quay lại planning, 2 lần đọc thêm context, 1 cuộc gọi sửa sản phẩm và 1 checkpoint ngân sách. Không cộng sửa harness giữa các phiên bản vào số can thiệp của một lượt bất biến; các sửa đó được ghi riêng trong bằng chứng.

Archive/manifest của từng lượt được giữ riêng và đã kiểm tra lại toàn bộ. Tại thời điểm chốt 0.7.5, 16 file runtime/runner của mã làm việc trùng byte với gói chạy benchmark. Archive benchmark có tài liệu trạng thái trước nghiệm thu; README/bằng chứng cuối được cập nhật sau đó. Test đã phê duyệt, nguồn sản phẩm và fingerprint môi trường đều khớp khi xác minh kết quả.

Giới hạn timeout ban đầu: 300000 ms; giới hạn hiệu lực sau các điều chỉnh được ghi nhận: 900000 ms. Lịch sử giữ 1 lỗi timeout. Nếu có can thiệp thì đây là kết quả có hỗ trợ, không phải thành công không can thiệp trong ngân sách ban đầu; vì vậy không suy ra ưu thế định lượng từ số cuộc gọi giữa các phiên bản.

312 thư mục fixture sinh ra đã được dọn; hồ sơ benchmark và mã test hồi quy được giữ lại. Xem [phương pháp và diễn giải](P0-FIXED-BENCHMARK.vi.md), [bằng chứng có cấu trúc](evidence/validation-v0.7.5.json) và [phục hồi crash](RECOVERY.md).

**Mức sử dụng phù hợp:** phát triển cá nhân có người đọc kế hoạch, duyệt hợp đồng và kiểm tra kết quả. Một workload tổng hợp không đủ kết luận chạy tự động mọi dự án hoặc vượt các harness khác. CLI resume probes đã đọc kỹ năng nhưng dùng file fallback; live bridge trong host, menu slash IDE, native sandbox, CI từ xa và đa hệ điều hành vẫn chưa được kiểm chứng đầy đủ. Dependency test được dựng động vẫn cần rà soát. Các pilot PostgreSQL/HA trước là bằng chứng riêng, không phải nội dung của lượt JSON greenfield này.
