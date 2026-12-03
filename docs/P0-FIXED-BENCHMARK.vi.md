# P0: từ ý tưởng đến nghiệm thu trên bản cố định

Đây là một workload tổng hợp để kiểm tra greenfield, không phải một khách hàng thực tế hay phép đo tỷ lệ thành công tổng quát. Trạng thái hiện tại và số đo nằm trong [bằng chứng phiên bản](evidence/validation-v0.7.6.json); [0.7.5](VALIDATION-v0.7.5.md) là kết quả lịch sử có hỗ trợ. Không cài global hoặc công bố trong đợt này.

## Cách đo

Ý tưởng ban đầu: công cụ đặt phòng họp cho một nhóm nhỏ, không đặt trùng và hủy được lịch của mình. Bộ câu trả lời của người yêu cầu được viết trước khi agent tạo đặc tả/test: Moon/Sun, Node.js HTTP JSON, một tiến trình, file JSON nguyên tử, UTC, tối đa tám giờ, khoảng thời gian kề nhau hợp lệ, chủ lịch mới được hủy, retry có request key, giữ dữ liệu qua restart và không tự xóa file hỏng.

Mỗi phiên bản dùng một gói cài riêng. Manifest SHA-256 bao phủ cả mã và dependency được cài; archive ban đầu được giữ riêng. Không vá bản harness đang chạy. Phiên bản 0.7.2 được giữ nguyên tại BLOCKED để làm đường cơ sở; phiên bản 0.7.3 chỉ dùng khám phá và probe kỹ năng; 0.7.4 dừng ở phân tích vì JSON lỗi cú pháp và không được cứu bằng sửa tay. Sau khi sửa, 0.7.5 được chạy lại từ đầu. Cùng bộ câu trả lời và route, nhưng đầu ra mô hình vẫn ngẫu nhiên.

Antigravity phụ trách thảo luận/phân tích/review, Codex phụ trách yêu cầu/thiết kế/test/triển khai/sửa lỗi. Đổi agent tại các ranh giới được cấu hình trước, đọc lại cùng hồ sơ dự án. Không giả định việc các CLI này chạy được đồng nghĩa giao diện slash menu trong IDE đã được kiểm thử.

## Quy tắc tính can thiệp

- Thao tác thông thường: trả lời bằng bộ dữ kiện đã cố định, đọc và duyệt kế hoạch, chủ động tiếp tục sau checkpoint ngân sách.
- Can thiệp kỹ thuật: người giám sát sửa sản phẩm/đặc tả/test/domain, sửa harness giữa lượt, thêm chỉ dẫn để thoát kẹt hoặc đổi chiến lược/provider vì lỗi.
- Retry tự động và yêu cầu đọc thêm context được tính riêng, không coi là thao tác của con người.
- Lỗi chuẩn bị driver được ghi riêng trước khi có cuộc gọi agent; không xóa lượt thất bại để tạo số đẹp.

Một lượt BLOCKED với không can thiệp vẫn là thất bại. Một lượt PASS sau can thiệp không chứng minh khả năng tự vận hành.

## Những sửa lỗi được kiểm chứng

1. Planning có thể trả domain đầy đủ qua trường `domain` được validate, thay vì bị hướng dẫn giữ nguyên template rỗng. Ghi trực tiếp qua `files` hoặc thay domain khi triển khai bị từ chối.
2. Thiết kế greenfield phải chọn interface/file cụ thể; yêu cầu đọc source chưa tồn tại trong planning nhận trạng thái `not-created`, không vòng lặp lỗi đọc file. Đường dẫn nhạy cảm và traversal vẫn bị chặn.
3. Phục hồi batch ghi file kiểm tra hash toàn bộ trước khi rollback. File người dùng sửa sau crash được giữ nguyên, journal mơ hồ dừng để xem xét. Xem [cơ chế phục hồi](RECOVERY.md).
4. JSON lỗi cú pháp từ một lượt CLI thành công được retry có giới hạn; không áp dụng nội dung chưa parse, không tự sửa chuỗi JSON. Lỗi provider/đăng nhập vẫn dừng.
5. Phân tích có thể chuyển về thiết kế/task để sửa mâu thuẫn kỹ thuật trong ngân sách cho phép. Không tự quyết thay người dùng khi còn câu hỏi nghiệp vụ có ảnh hưởng.
6. Gate kiểm tra các đường dẫn test tĩnh trong runner/helper để yêu cầu khai báo đóng băng assertion/fixture liên quan. Không phải dependency graph đầy đủ: đường dẫn được dựng động vẫn cần đọc lại.
7. Bản 0.7.6 đưa các khoảng trống mapping nghiệp vụ trở lại analysis tự động trước approval. Câu hỏi nghiệp vụ chưa trả lời vẫn yêu cầu quyết định.
8. Test timeout có thể đưa vào vòng repair hữu hạn khi `repairTestTimeouts` bật; lỗi spawn/output/dừng cây tiến trình vẫn BLOCKED. Cấu hình mới bật mặc định, dự án cũ cần opt-in. Dữ kiện timeout/exit code được đưa rõ vào context sửa lỗi.

## Phép thử lỗi sau nghiệm thu

Sau greenfield 0.7.5 PASS và oracle 15/15, người giám sát cố ý đổi một hằng phòng từ Sun thành Eclipse. Đây là một thao tác gây lỗi có kiểm soát, tách khỏi tổng can thiệp greenfield. Test retry/restart bị treo do listener chưa được cleanup khi assertion đầu tiên thất bại; controller 0.7.5 dừng BLOCKED và không sửa. Giữ nguyên sản phẩm đang lỗi, test/đặc tả đã phê duyệt, nâng controller bất biến lên 0.7.6 và bật timeout repair: ba cuộc gọi agent đưa về PASS, oracle lại 15/15 và source trở lại đúng byte trước khi gây lỗi. Lần nâng controller là một can thiệp phục hồi được ghi riêng; không tính thành khả năng của 0.7.5.

Lượt greenfield 0.7.6 dùng ngân sách 900 giây và chính sách timeout ngay từ đầu. Nó đã gặp một lỗi xác thực Antigravity rồi lỗi 401 Codex; retry thủ công được tính là can thiệp dịch vụ, không che bằng số lần sửa source bằng không. Không đổi token hoặc nới quyền agent để vượt lỗi. Trạng thái nghiệm thu cuối chỉ được ghi sau checks/reviews và oracle độc lập.

Kiểm thử kill tiến trình bao gồm journal/file cũ/file mới, xung đột sau crash, bốn ranh giới mở lại kế hoạch và crash sau lưu receipt phê duyệt. Receipt tồn tại không được coi là nghiệm thu.

## Kiểm chứng độc lập

Checklist hành vi được đặt trước triển khai. Oracle dùng interface agent đã công bố, chạy HTTP thật và tiến trình sản phẩm riêng, kiểm tra đặt trùng, đặt đồng thời, kề giờ, quyền hủy, retry đồng thời, retry sau hủy/restart, validation, biên tám giờ, độ bền dữ liệu và hai dạng file hỏng. Oracle không được đưa vào context của agent sản phẩm. Nó bao phủ các hành vi đã chọn, không chứng minh mọi nhánh đều đúng.

Probe `$teimmo-resume` của Codex và `/teimmo-resume` của Antigravity chạy trong CLI chỉ đọc, trên dự án khám phá. Cả hai đọc các file kỹ năng và mô tả được trạng thái/nghiệp vụ; command bridge không thực thi được trong các probe đó nên dùng fallback đọc file. Đây không phải bằng chứng đã kiểm thử menu IDE, native sandbox hay sửa sản phẩm qua host chat.

## Giới hạn để quyết định sử dụng

Dùng có giám sát: đọc hợp đồng, kiểm tra cả file runner lẫn file assertion được đóng băng, duyệt quyền và kết quả. Cần thêm workload độc lập, chạy lặp lại, bridge/native host hoạt động thực tế và CI nhiều hệ điều hành trước khi tuyên bố dùng tự động hằng ngày. Các pilot PostgreSQL trước đây là bằng chứng riêng; lượt greenfield này dùng JSON để tách chất lượng quy trình khỏi hạ tầng database.
