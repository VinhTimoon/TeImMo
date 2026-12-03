# Failover tự động, network partition và tải 10 phút — 03/12/2026

Kết quả: **complete/PASS**, Codex triển khai và Antigravity phân tích/review. Bốn nhóm ca nghiệm thu đạt, task accepted đúng một lần và hash test đã phê duyệt giữ nguyên. Bản TeImMo cục bộ hiện là 0.7.2; regression controller đạt **95/95**. Không cài global, không public.

## Topology và giới hạn thí nghiệm

Pilot riêng ở examples/postgres-ha-pilot dùng PostgreSQL16.4 với Patroni4.1.5 trên ba node dữ liệu, cùng ba node etcd3.5.17. Mỗi ca tự tạo bridge network, volume và container có nhãn ha-partition-validation; không truy cập database dự án hiện có. Image Patroni được build riêng, dependency không cài vào Python/global của máy chủ.

Patroni thực hiện election; test không gọi promote hoặc ép role để vượt qua ca failover. Cấu hình có TTL20s, loop_wait1s, retry_timeout3s, synchronous_mode và synchronous_mode_strict bật, synchronous_node_count1, failsafe_mode tắt, watchdog tắt. maximum_lag_on_failover=1048576. Trước fault phải chờ cả SQL synchronous state lẫn DCS đăng ký sync_standby. Tất cả node vẫn trên một Docker host, không phải HA khác máy/vùng.

## Lỗi thực tế và thay đổi

- Runner cũ chỉ nhìn SQL writable và vẫn migration khi REST authority không xác nhận được. Codex thêm ops/ha_migrate.py: GET /primary phải200 với timeout có giới hạn; kiểm tra lại ở mỗi candidate/round, retry transient có giới hạn, lỗi SQL xác định phải truyền ra, không fallback bỏ REST và không lộ credential trong RuntimeError.
- Client cũ chờ I/O trên socket đã mở khi network partition; connect_timeout và statement_timeout phía server không đủ. Codex thêm ClientConnection với per-wait timeout5s, đóng kết nối cùng thread khi lỗi. Oracle độc lập dùng server khỏe và pg_sleep12 xác nhận client ngắt sau 5,01s, kết nối đóng, server vẫn truy cập được.
- TeImMo lưu PAUSED/PASS cũ trong lúc check dài chạy. Controller nay persist RUNNING trước verification/baseline; regression thật khởi chạy recheck chậm, đọc status khi lock đang giữ và xác nhận RUNNING rồi mới PASS.

Các thay đổi HA/client nằm trong pilot, không tự động bật HA hay gắn driver vào mọi dự án do TeImMo điều khiển. Bounded retry rounds không có nghĩa mọi câu SQL của migration có deadline tổng thể; đường migration đang chạy dưới network-blackhole chưa được nghiệm thu đầy đủ.

## Kết quả nghiệm thu chức năng

| Kịch bản | Kết quả |
|---|---|
| Kill primary khi migration đang chạy | Patroni tự election, runner tiếp tục tới v003_ha; 252 acknowledged commit đều còn |
| Primary bị tách khỏi bridge | Tự demote/election, writer tiếp tục trước khi heal; old node rejoin thành replica |
| Mất2/3 etcd network members | Sau demotion không có leader/migration và không tăng acknowledged writes; heal quorum tự hồi phục |
| Validation và deterministic SQL | Tham số sai bị từ chối trước I/O; non200/unavailable REST không được migration; lỗi chia cho0 chỉ thử1 lần, version không tăng sai |

Election của ca kill đo khoảng 21,55s, khoảng ngừng có ack lớn nhất 27,06s. Đây là downtime đo được trong fixture, không phải zero downtime/SLA. Khi mất quorum, fixture quan sát và kiểm tra ngừng ghi sau demotion, không yêu cầu dừng ngay ở thời điểm network disconnect.

## Soak độc lập 10 phút

Mã source giữ nguyên hash từ đầu đến cuối phép thử. Bắt đầu với10.000 dòng và8 writer; chạy 600,33s, 148.758 commit được xác nhận, 148.758 dòng write quan sát được, thiếu **0** acknowledged commit. Có 5.747 lỗi/retry kết nối trong các fault; khoảng ngừng ack dài nhất 27,7s. Lỗi trong fault không bị coi là giao dịch đã được xác nhận.

Ba sự kiện được tiêm xấp xỉ phút1/3/6: kill primary rồi start lại và tự rejoin, cô lập primary khỏi mạng rồi heal, cô lập đa số etcd rồi heal. Không promote thủ công. Thời gian hoàn tất từng sự kiện (bao gồm điều kiện rejoin/progress, không chỉ election):

- primary_kill_auto_election_rejoin: 31,55s.
- primary_network_partition_auto_election_rejoin: 24,47s.
- etcd_majority_network_partition_fail_closed_and_recover: 31,16s.

Observer lấy 497 mẫu vai trò SQL qua docker exec để vẫn nhìn được node bị cô lập; không quan sát nhiều hơn một SQL primary trong cùng mẫu. Có khoảng nghỉ cấu hình0,5s cộng thời gian truy vấn/exec, không phải đo liên tục hoặc chứng minh không thể split brain. Không có hardware watchdog/fencing hoặc process-pause/network-asymmetry qualification.

Writer dùng synchronous_commit=remote_apply và Patroni strict synchronous mode. Kết luận không thiếu acknowledged commit chỉ áp dụng ca/config đã đo, không suy ra RPO=0 cho async replication hoặc mọi lỗi phối hợp. Không chứng minh exactly-once cho commit có kết quả không rõ khi mất kết nối.

## Tính minh bạch và lượt bị loại

Người điều phối viết fixture, hợp đồng và oracle, sửa readiness trước approval; đây là pilot có giám sát, không phải benchmark tự triển khai bằng một phiên bản cố định. Analysis yêu cầu bổ sung coverage và các check được hoàn thiện trước khi đóng băng.

Một lượt chẩn đoán ban đầu fault trước khi DCS sync state sẵn sàng đã bị dừng và dọn; không dùng để đánh giá election cuối. Một verification bị người điều phối ngắt nhầm khi baseline vừa kết thúc; lịch sử giữ FAIL của lượt đó, operator note giải thích và recheck nguyên source sau đó đạt. Hai lượt soak bị loại vì script dùng cổng Docker cũ sau restart, rồi assert SQL role quá sớm sau REST cached readiness. Script được sửa refresh port và chờ đồng thời REST/SQL; không bỏ điều kiện replica hoặc thay mã sản phẩm. Chỉ lượt đủ10 phút có source hash giữ nguyên mới được tính.

## Dọn dẹp, tài liệu và mức độ ổn định

Từng ca cleanup container, volume, network của riêng nó kể cả lỗi; manifest và kiểm kê Docker được lưu. Các container/volume/network và fixture regression sinh tự động được dọn sau hoàn tất. Image Patroni/etcd và Dockerfile được giữ làm cache tái hiện trong .cache; đây là dependency cục bộ, không phải dịch vụ chạy nền hay cài global. Log/config ở .harness và reports giữ riêng, không đưa vào Git. Backup/PITR đã kiểm tra ở [pilot trước](POSTGRES-RESILIENCE-PILOT.vi.md).

Có cơ sở dùng TeImMo có giám sát cho phát triển hằng ngày với Codex proposal mode, Antigravity review và test DB thực thi. Lỗi authority, deadline client và trạng thái check dài đều được tái hiện/xử lý. Khả năng chịu fault của ứng dụng phụ thuộc Patroni/etcd, driver, timeout và runbook của dự án; TeImMo không thay thế các thành phần đó.

Chưa đủ để giao tự động HA/migration production.10 phút không thay thế soak hàng giờ/ngày. Còn thiếu topology khác host, phân vùng bất đối xứng, process bị treo/pause, hardware fencing, async-loss window, client connection pool production, tải hỗn hợp nhiều phiên bản, và in-flight migration dưới network-blackhole. Native Codex sandbox và CI từ xa đa nền tảng vẫn cần xác nhận.

Nguồn cấu hình: [Patroni replication modes](https://patroni.readthedocs.io/en/latest/replication_modes.html), [dynamic configuration](https://patroni.readthedocs.io/en/latest/dynamic_configuration.html), [REST authority endpoints](https://patroni.readthedocs.io/en/latest/rest_api.html). Bằng chứng chi tiết cục bộ: reports/postgres-ha-pilot.json, reports/ha-soak.json và reports/ha-client-deadline.json. Fixture/image của pilot là vật liệu thử cục bộ, không được đóng gói như tính năng HA production trong npm.
