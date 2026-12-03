# PostgreSQL và migration — 03/12/2026

Kết quả nghiệm thu trước dọn môi trường: **complete/PASS**. Hai task accepted đúng một lần, bảy ca nghiệm thu đạt, ba ca oracle độc lập đạt. Codex triển khai và sửa lỗi cố ý; Antigravity phân tích và review. Không cài global, không public.

## Môi trường và phạm vi

Pilot nhiều module riêng gồm Flask API, service, repository SQLAlchemy/psycopg và Alembic. PostgreSQL 16.4 chạy trong container `teimmo-pg-pilot`, chỉ mở loopback cổng 25433, không mount thư mục host hay volume dự án; anonymous volume riêng do image tạo được xóa sau test. Mỗi ca test dùng schema ngẫu nhiên riêng và xóa khi kết thúc. Python dependency ở venv riêng. Không kết nối database dự án đang có.

Đây là workload được dựng để kiểm tra PostgreSQL và migration, không phải ứng dụng production bên ngoài. [Pilot Flaskr/SQLite trước đó](EXTERNAL-SQLITE-PILOT.vi.md) cung cấp bằng chứng trên mã upstream chính thức.

## Kịch bản đạt

| Kiểm tra | Bằng chứng |
|---|---|
| Upgrade dữ liệu v001 lên v002 | Giữ id, title, author; thêm published=false và version=0 |
| Lặp upgrade head | Không thêm dòng hoặc phá dữ liệu |
| Downgrade/reupgrade | Bỏ đúng hai cột mới, giữ các dòng cũ, nâng lại được |
| Migration lỗi | PostgreSQL division-by-zero sau ALTER/INSERT; rollback DDL, dữ liệu và version Alembic |
| Publication transaction | Commit thay đổi, giữ author/title, stale version hoặc đã published nhận409 |
| Quyền và payload | Actor khác nhận403, dòng thiếu404, payload không hợp lệ400; dữ liệu giữ nguyên |
| Concurrency | Hai request cùng version: một200, một409; version tăng một lần |
| Oracle schema độc lập | NOT NULL và default đúng cho cả dữ liệu cũ/lần insert mới; explicit NULL bị từ chối |
| Oracle concurrency độc lập | 20 request đồng thời: một200, mười chín409 |
| Oracle rollback độc lập | Constraint database từ chối UPDATE; published/version được rollback |

## Vòng sửa và review

Sau PASS đầu, người điều phối cố ý vô hiệu hóa kiểm tra tác giả ở repository. Test API đã thất bại trước khi gọi agent. TeImMo ghi verification FAIL, Codex khôi phục kiểm tra quyền, toàn bộ test xanh, Antigravity review đặc tả và chất lượng đạt. Vòng này dùng ba lời gọi; toàn pilot dùng mười hai lời gọi. Hash test được phê duyệt giữ nguyên, mỗi task chỉ accepted một lần.

Không phát hiện lỗi controller mới trong pilot này. Bản sửa unittest discovery từ pilot SQLite hoạt động với các check Python ở đây. Test PostgreSQL được thực thi thật; không suy kết quả từ câu trả lời agent. Người điều phối viết hợp đồng/test, oracle và tiêm lỗi; đây là lượt có giám sát, không phải benchmark tự vận hành hoàn toàn bằng một phiên bản cố định.

Bộ regression TeImMo sau pilot đạt **94/94 test**. Kiểm tra file công bố, giấy phép và liên kết nội bộ cũng đạt. Không bổ sung test nguồn trùng vì pilot này không phát hiện lỗi controller mới.

## Dọn dẹp và bằng chứng

Sau nghiệm thu, schema thử còn lại là 0. Container riêng được xóa cùng dữ liệu tạm; không có volume cần giữ. Dependency venv, mã pilot và audit được giữ cục bộ để tái hiện. Fixture sinh ra khi chạy test harness được dọn; test nguồn bắt lỗi thực tế vẫn giữ.

Fingerprint của pilot có Python dependency lock và bản ghi runtime container. Sau khi xóa container, bản ghi runtime chuyển unavailable làm trạng thái hiện tại thành **STALE** có chủ đích. Báo cáo giữ PASS tại thời điểm database tồn tại; không coi đây là bằng chứng database vẫn chạy sau dọn dẹp. TeImMo không tự dò trạng thái database ngoài hệ thống; phải quản lý đầu vào fingerprint hoặc chạy lại test khi môi trường đổi.

Log và chi tiết đầy đủ ở `reports/postgres-migration-pilot.json`, `reports/postgres-independent.txt`, cùng `.harness` trong pilot; các thư mục đó bị Git bỏ qua.

## Đánh giá dùng hằng ngày

Có thêm cơ sở dùng cá nhân có giám sát với Codex proposal mode, Antigravity review và dự án có test PostgreSQL/migration rõ ràng. Người dùng vẫn phải xem assertion, phạm vi migration, finding và trạng thái cuối. Actor_id trong API chỉ mô phỏng danh tính; pilot không triển khai authentication production.

Chưa kiểm thử nhiều migration runner đồng thời, migration trên tập dữ liệu production lớn, migration không transactional như CREATE INDEX CONCURRENTLY, nâng cấp major PostgreSQL, backup/restore, failover hoặc tải kéo dài. Native agent sandbox và remote CI đa hệ điều hành vẫn chưa được nghiệm thu. Không nên dùng các kết quả này để cho phép agent tự migration production hoặc cam kết hoạt động ổn định trên mọi dự án.
