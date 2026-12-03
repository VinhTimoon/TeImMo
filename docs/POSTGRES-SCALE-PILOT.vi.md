# Migration dữ liệu lớn, nhiều runner và backup/restore — 03/12/2026

Kết quả nghiệm thu trước dọn môi trường: **complete/PASS**. Codex triển khai bản sửa; Antigravity phân tích, review đặc tả và review chất lượng. Regression TeImMo đạt **94/94**. Không cài global hay public.

## Phạm vi và kết quả đo

Pilot mở rộng ứng dụng PostgreSQL/Alembic nhiều module trước đó, nằm riêng tại `examples/postgres-scale-pilot`. Đây là workload do người điều phối thiết kế để thử các failure mode, không phải dữ liệu khách hàng hoặc hệ thống production. PostgreSQL 16.4 chạy trong container `teimmo-pg-scale` chỉ bind loopback25434, không mount dữ liệu dự án khác. Mỗi ca test dùng schema mới; restore dùng database mới.

| Kiểm tra | Kết quả |
|---|---|
| Dữ liệu cũ | 1.000.000 dòng; bảng và index 163.799.040 byte (~156 MiB) |
| Upgrade v001→v002 | Giữ fingerprint toàn bộ id/author/title; published=false, version=0 cho mọi dòng |
| Migration sau đó UPDATE toàn bảng rồi lỗi | Rollback dữ liệu, giữ version v002 |
| Baseline 8 migration runner | Chỉ 1/8 thành công, các runner khác gặp tranh chấp DDL |
| Sau sửa điều phối | 8/8 thành công, một head và một cột probe; dữ liệu giữ nguyên |
| Lặp lại độc lập | 5 vòng × 8 tiến trình trên schema mới: 40/40 thành công |
| Chờ advisory lock 500ms | Thất bại với lỗi lock timeout, không tăng version; nhả lock rồi retry thành công |
| Backup custom | 25.136.818 byte, khoảng 3,9 giây trong lượt cuối |
| Restore database mới | Khoảng 1,7 giây; fingerprint và version v001 khớp; nâng tiếp v002 thành công |
| Oracle độc lập | Schema khác không bị lock chặn; ngắt backend giữa migration rollback DDL/version, nhả lock và retry thành công |

Lượt nghiệm thu cuối có 11 ca được đặt tên trong ba check: 3 migration, 4 API và 4 scale. Hai oracle độc lập và năm vòng concurrency không được tính thành hành vi độc lập bổ sung cho mọi runner. Các test đã phê duyệt giữ nguyên hash trong triển khai/review. Task được accepted đúng một lần.

Upgrade cuối khoảng 0,078 giây vì đây là thêm cột với constant default theo cơ chế PostgreSQL. Không suy ra thời gian này cho backfill nặng hoặc migration có rewrite toàn bảng. Dữ liệu tổng hợp có độ nén cao, nên kích thước dump và thời gian backup/restore không phải SLA cho production. Không có workload ứng dụng ghi liên tục trong lúc migration.

## Lỗi và thay đổi

Baseline tái hiện lỗi migration đồng thời bằng các tiến trình Python riêng, có cùng điểm xuất phát và revision probe để tạo cửa sổ cạnh tranh. Mã môi trường Alembic trước đó không khóa trước khi đọc revision và chạy DDL.

Codex sửa `migrations/env.py` trong pilot: mở outer transaction, lấy `pg_advisory_xact_lock` theo khóa hash của database+schema+giao thức trước khi Alembic đọc revision, rồi giữ cùng connection/transaction xuyên suốt DDL và version stamping. Không nuốt lỗi; engine được dispose trong finally. Các runner đều phải dùng cùng giao thức này. Một runner cũ không lấy lock vẫn có thể cạnh tranh.

Oracle độc lập ngắt đúng backend đang chạy revision probe sau ALTER TABLE; version trở về v001, cả cột v002 lẫn cột probe đều biến mất, dữ liệu cũ còn nguyên và lần chạy sau thành công. Đây là kiểm tra mất kết nối database, không phải mô phỏng mọi sự cố máy chủ/ổ đĩa.

TeImMo được sửa thông báo source guard để báo workspace thay đổi trong lúc agent chạy thay vì luôn quy hành động cho agent. Trigger quan sát được là người điều phối sửa fixture khi analysis đang chạy. Guard đã dừng đúng, phân tích được chạy lại với snapshot ổn định. Một lỗi bind-parameter trong fixture giữ lock cũng đã được sửa trước khi phê duyệt. Không sửa assertion để che lỗi migration; baseline sau sửa fixture vẫn đỏ ở đúng hai ca concurrency và lock protocol.

Tổng lịch sử có 7 lời gọi agent, gồm analysis phải chạy lại. Người điều phối viết hợp đồng, fixture, oracle và xử lý môi trường. Đây là pilot có giám sát, không phải benchmark tự động bằng một phiên bản cố định. Bản sửa migration nằm trong pilot; nó không tự thêm lock cho mọi dự án TeImMo điều khiển.

## Backup/restore và dọn dẹp

Backup dùng `pg_dump -Fc --schema`, restore vào database mới bằng `pg_restore --exit-on-error --no-owner --no-privileges`. Đây là logical backup cho schema/data thử, không phải backup toàn cluster: chưa kiểm tra role, quyền, extension, tablespace, WAL/PITR hoặc restore khác major version. Các số đo được ghi trong `reports/postgres-scale-pilot.json`.

Sau nghiệm thu không còn schema thử, database restore hoặc dump trong container. Container và anonymous volume riêng được xóa; fixture sinh tự động của bộ regression cũng được dọn. Mã pilot, venv và audit còn giữ cục bộ để tái hiện. Fingerprint runtime được chuyển unavailable sau dọn nên trạng thái hiện tại là **STALE** có chủ đích, báo cáo giữ PASS tại thời điểm kiểm thử. TeImMo không tự theo dõi database ngoài hệ thống; phải cập nhật evidenceInputs hoặc chạy lại test khi môi trường thay đổi.

## Mức độ ổn định để dùng hằng ngày

Có cơ sở dùng cá nhân có giám sát với Codex proposal mode và Antigravity phân tích/review, kể cả thay đổi PostgreSQL có migration, nếu dự án có test thực thi và quy trình rollback/restore rõ ràng. Kết quả mới chứng minh một race thực sự được phát hiện, sửa và kiểm tra lặp lại, cùng đường backup→restore→upgrade có đối chiếu nội dung.

Chưa đủ để giao agent tự migration production: chưa nghiệm thu hàng trăm GB/TB, sustained mixed-version traffic, online/nontransactional DDL như CREATE INDEX CONCURRENTLY, failover, PITR hay backup đang có tải ghi lớn. Native Codex sandbox và CI từ xa đa nền tảng vẫn cần xác nhận riêng. Antigravity CLI hiện có bằng chứng proposal/repair/review thực tế; không suy rộng sang mọi mode/host.

Xem thêm [pilot PostgreSQL cơ bản](POSTGRES-MIGRATION-PILOT.vi.md), [Flaskr/SQLite](EXTERNAL-SQLITE-PILOT.vi.md) và [phục hồi BLOCKED](RECOVERY.md).
