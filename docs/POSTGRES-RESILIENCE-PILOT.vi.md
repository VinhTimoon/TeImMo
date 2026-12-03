# Migration dưới tải ghi, failover và PITR — 03/12/2026

Kết quả: **complete/PASS**, Codex triển khai runner và Antigravity phân tích/review. Bản sửa xử lý lỗi thực tế: runner một endpoint bị ngắt migration khi primary chết và không tiếp tục được trên standby đã promote. Tài nguyên thử đã được teardown, không cài global hoặc public.

## Môi trường và hợp đồng

Pilot riêng tại `examples/postgres-resilience-pilot`, kế thừa migration PostgreSQL/Alembic và advisory lock đã kiểm thử. Mỗi ca dựng primary, archive, standby/recovery khi cần, bridge network và named volume riêng với nhãn `teimmo.purpose=resilience-validation`. Tất cả trên một Docker host, cổng chỉ bind loopback. Không dùng dữ liệu hoặc database dự án hiện có.

Baseline có 100.000 dòng. Writer insert vào chính bảng post trong khi migration chạy, theo dõi danh sách giao dịch được xác nhận sau commit. Revision probe cố ý giữ DDL lock 2 giây hoặc 6 giây để tạo khoảng gián đoạn có thể kiểm chứng. Đây là dữ liệu tổng hợp và thời gian probe được chọn để thử failure mode, không phải benchmark production.

## Kết quả thực thi

| Kịch bản | Bằng chứng cuối |
|---|---|
| Tải ghi qua migration | 4 writer, 255 commit được xác nhận, đủ 255 dòng; không lỗi kết nối |
| Tải ghi dài hơn độc lập | 8 writer trong 60,14 giây, 28.869 commit được xác nhận và đủ dữ liệu; không lỗi kết nối |
| DDL lock | Transaction chờ lâu nhất khoảng 2,016 giây trong ca giữ lock 2 giây; có blocking, không phải zero downtime |
| Migration lỗi SQL | Sequence counter chứng minh lỗi chia cho 0 chỉ thử một lần, exception được truyền ra và version không tăng sai |
| Failover khi migration đang chạy | Kill primary bằng SIGKILL, xác nhận đã dừng trước promote; runner retry migration tới v003_failover trên primary mới |
| Dữ liệu sau failover | 333 commit được xác nhận, đủ 333 dòng; 156 commit đã được xác nhận trước kill; không thiếu commit được xác nhận |
| Gián đoạn failover | 27 lỗi kết nối được writer ghi nhận rồi reconnect; transaction lâu nhất khoảng 6 giây do probe và retry. Promote riêng mất ~0,734 giây, không phải RTO toàn ứng dụng |
| PITR sau migration | Physical backup v001 + WAL archive khôi phục tới timestamp sau v002 và marker nhưng trước giao dịch phá dữ liệu: 100.232 dòng, fingerprint và version khớp; không còn corrupted/discard-marker |
| PITR trước migration (oracle) | Khôi phục tới timestamp sớm hơn: version v001 và schema chưa có cột published; dữ liệu/marker trước migration khớp |
| Oracle endpoint/validation | Bỏ qua standby read-only, dùng writable endpoint; từ chối tham số không hợp lệ trước khi truy cập database |

Ba ca nghiệm thu được thực thi ở task và tích hợp, cả hai review tích hợp đạt. Ba oracle độc lập và một phép thử tải 60 giây không được đưa vào context cho agent triển khai. Tổng 6 lời gọi agent. Hash bộ test đã phê duyệt giữ nguyên; task chỉ accepted một lần.

## Sửa lỗi gì

Codex bổ sung `ops/resilient_migrate.py` trong pilot: kiểm tra endpoint writable, dùng Config mới cho mỗi lần Alembic thực thi, giới hạn số vòng và delay, phân biệt lỗi kết nối/shutdown/read-only có thể retry với lỗi SQL xác định phải dừng ngay. Probe endpoint không loại bỏ race giữa probe và execution, vì vậy đường thực thi cũng phân loại lỗi failover. Kết nối probe được đóng; không tự downgrade hay restore database khi gặp lỗi.

Baseline đã đạt tải ghi và PITR nhưng lỗi kết nối sau kill primary làm runner dừng. Sau sửa, cùng test đã đóng băng chạy tới PASS trên primary mới. Bản sửa nằm trong runner của pilot; TeImMo không tự động thay cấu hình HA hay migration runner của mọi dự án.

Người điều phối viết hợp đồng/fixture, dựng topology, tác động lỗi và oracle. Đây là pilot có giám sát, không phải benchmark tự triển khai hoàn toàn bằng một phiên bản cố định.

## Điều kiện quan trọng

Failover dùng synchronous streaming replication và writer đặt synchronous_commit=remote_apply. Vì vậy kết luận không thiếu acknowledged commit chỉ áp dụng cấu hình/ca đã đo; không suy ra RPO=0 cho asynchronous replication. Primary cũ đã bị dừng trước khi promote. Không có Patroni/quorum hoặc phát hiện failover tự động; writer thử lại các endpoint đã biết, đây không phải giải pháp chống split brain khi network partition.

PITR dùng `pg_basebackup` dạng physical, archive WAL liên tục, `recovery_target_time` và promote cluster phục hồi. `pg_dump` không thay thế base backup trong đường này. Xem [PITR PostgreSQL16](https://www.postgresql.org/docs/16/continuous-archiving.html) và [streaming/synchronous standby](https://www.postgresql.org/docs/16/warm-standby.html). Bản backup, WAL và primary đều trên một Docker host; chưa thử mất host hoặc archive off-site. Thời gian restore ~1,8 giây trong ca nhỏ là số đo cục bộ, không phải cam kết RTO.

Chỉ đối chiếu commit đã được client xác nhận, không chứng minh exactly-once cho yêu cầu có kết quả commit không rõ sau mất kết nối. Không có authentication production, tải hỗn hợp nhiều phiên bản ứng dụng, pg_rewind/rejoin primary cũ, archive bị thiếu/hỏng, timeline fork hoặc sự cố ổ đĩa/mạng phân vùng trong phạm vi này.

## Dọn dẹp và tái hiện

Mỗi ca tự dựng rồi xóa container, volume (gồm dữ liệu, physical backup và archive WAL) cùng network của nó; kiểm tra manifest và Docker xác nhận không còn tài nguyên có nhãn pilot. Mã fixture, venv và log ở `.harness` được giữ cục bộ; backup/WAL chỉ dùng thử đã được xóa. Các fixture sinh tự động của regression harness cũng được dọn.

Khác pilot dùng một database cố định, các check này tự provision tài nguyên nên teardown sau check là hành vi bình thường. PASS lưu bằng chứng tại thời điểm chạy, không có nghĩa cụm PostgreSQL vẫn tồn tại. Muốn xác minh mới phải chạy lại check trên máy có Docker/dependency phù hợp. Fingerprint có dependency lock và image/server metadata, không tự giám sát trạng thái hệ thống ngoài TeImMo.

Chi tiết: `reports/postgres-resilience-pilot.json`, `reports/resilience-independent.txt`, `reports/resilience-load.json`, cùng `.harness` của pilot; các file cục bộ này không công bố trong Git. Các báo cáo trước: [scale/concurrency/restore](POSTGRES-SCALE-PILOT.vi.md), [PostgreSQL cơ bản](POSTGRES-MIGRATION-PILOT.vi.md).

Regression TeImMo cuối đạt **94/94 test**. Đã dọn thêm 60 thư mục fixture sinh tự động và xác nhận Docker không còn container/volume/network có nhãn pilot. Các test nguồn bảo vệ lỗi thực tế vẫn giữ; không thêm test trùng chỉ để tăng số lượng.

## Đánh giá dùng hằng ngày

Có thêm cơ sở dùng TeImMo có giám sát với Codex proposal mode và Antigravity phân tích/review trên dự án có test database thực thi, retry policy rõ và runbook recovery được kiểm tra. Đường lỗi connection-loss→retry→nghiệm thu, migration có DDL blocking và PITR ở hai ranh giới schema đều đã được quan sát.

Chưa đủ để giao tự động migration/HA production. 60 giây là thử chức năng dưới tải ngắn, chưa phải soak test hàng giờ/ngày. Còn thiếu failover khác host/quorum, network partition, async data-loss window, WAL thiếu/hỏng, PITR timeline phức tạp, sustained production traffic và restore quy mô lớn. Native Codex sandbox và CI đa nền tảng từ xa vẫn cần xác nhận riêng.
