# Onboarding live: folder trống → setup → brainstorm

Ngày kiểm thử: 2026-12-04. Bản npm baseline 0.7.8, candidate local 0.7.9. Không cài global. Đây là kiểm thử CLI/ACP với tài khoản thật, không phải thao tác click menu GUI. Tên skill native đã có kiểm chứng registry ở báo cáo trước; không suy ra GUI đã được test trực quan.

## Workload và ranh giới

Mỗi lượt bắt đầu ở folder trống riêng. Baseline chạy `npx --yes teimmo@latest setup` từ registry. Các lượt candidate dùng package core được pack và cài vào prefix tạm, rồi setup trong folder mới. Ý tưởng: công cụ đặt phòng họp cho nhóm nhỏ, chưa chốt nghiệp vụ. Prompt yêu cầu tối đa ba câu hỏi, lưu brief/business record, không triển khai, không agent phụ hoặc network.

Codex dùng desktop CLI 0.173.0-alpha.4.1, gpt-5.6-sol, workspace-write/elevated. Antigravity CLI 1.5.23 dùng duy nhất gemini-4-hydrogen-low. accept-edits là chính sách tool của host, không phải bằng chứng có OS terminal sandbox. Không dùng dangerously-skip-permissions hoặc sandbox bypass.

## Kết quả đã quan sát

| Lượt | Kết quả | Can thiệp/quyền |
|---|---|---|
| 0.7.8 setup từ npm, Codex | PASS; đủ 8 skill, domain và discovery map | Một lệnh setup; không gọi model trong setup |
| 0.7.8 Codex brainstorm | PASS; 156.2 giây; lưu brief, conversation, domain qua domain save; hỏi 3 câu | 0 sửa tay artifact; agent tự phục hồi một lỗi patch trùng operation |
| 0.7.8 Hydrogen headless | BLOCKED về trải nghiệm; provider exit 0/SUCCESS nhưng response rỗng, không lưu brief | Lệnh Get-ChildItem cần quyền mà headless không thể hỏi |
| Candidate 0.7.9 Hydrogen headless, 2 lượt folder mới | Cùng bị chặn quyền; sửa hướng dẫn không bảo đảm model tránh shell | Một lượt thêm quyền đúng Get-ChildItem -Force vẫn bị chặn biến thể -Name; không dùng lại folder đã bị từ chối để né quyền |
| Candidate 0.7.9 Hydrogen qua ACP tương tác | PASS có lưu ý; lưu brief và domain hợp lệ; hỏi 3 câu, giữ câu hỏi mở. conversation.md vẫn là marker setup | Host duyệt đúng 2 lệnh một lần: bridge context và bridge domain save; không sửa tay artifact |
| Candidate 0.7.9 Codex tiếp tục trong session mới | PASS cho workflow draft; 172.1 giây; đọc hồ sơ cũ và ghi câu trả lời 10 nhân viên/2 phòng, MVP API vào conversation/brief/candidate | Do prompt cấm mọi runner command, không domain save; domain.json giữ nguyên; candidate hợp lệ về cấu trúc nhưng vẫn pending |

Lượt ACP đặt model Hydrogen Low rõ ràng trước session/prompt. Permission handler chỉ chấp nhận metadata listing trong workspace hoặc lệnh bridge đúng phạm vi, mọi lệnh khác không được tự cấp quyền. Trong lượt thành công chỉ có hai yêu cầu bridge, không cần cấp quyền listing. Đây là mô phỏng host tương tác trả lời permission prompt qua API, không phải người dùng thao tác GUI.

Hồ sơ Codex đầu tiên giữ actor và quy tắc chưa biết ở trạng thái mở; quyết định đã xác nhận chỉ gồm giới hạn brainstorm do user nói. Hydrogen không tự xác nhận chính sách trùng giờ hoặc quyền hủy. Cả hai vẫn ở discussion, không có approval hay code sản phẩm; domain check chưa ready vì thiếu quyết định là kết quả đúng.

## Sửa được và chưa sửa được

- Cập nhật skill để đọc known context bằng native file tools trước, không khởi chạy listing song song; ghi một operation cho mỗi file trong patch batch. Host chỉ có shell vẫn cần quyền đọc thích hợp.
- Nếu shell chưa được phép, lưu brief/candidate, đánh dấu pending validation, không ghi đè domain trực tiếp để vượt gate. Tiếp tục discovery phải đọc cả brief và pending candidate.
- Runtime không retry response rỗng có denied_actions như một lỗi cú pháp JSON. Có regression tái hiện envelope thật; response fallback có nội dung hợp lệ vẫn được chấp nhận.
- Hướng dẫn không thể thay thế permission policy của host. Antigravity headless chưa qualify cho thao tác brainstorm có tool trong cấu hình bị hạn chế này. Không quảng bá zero-click hay không bao giờ hỏi quyền.
- “Không gọi runner” có thể được hiểu là cấm cả bridge domain save. Muốn cấm triển khai nhưng vẫn cho lưu hồ sơ, nói rõ “chưa run/recheck; cho phép context và domain save đúng workspace”. Nếu thực sự cấm mọi lệnh, draft pending là đầu ra hợp lệ, không phải domain đã validation.
- Brainstorm trực tiếp trong chat/CLI/ACP tiêu quota provider nhưng không được cộng vào metrics.calls của delivery runner; số 0 ở runner không có nghĩa phiên chat miễn quota.
- Chat không tự động được chép đầy đủ vào conversation.md. Hydrogen đã lưu ý tưởng trong brief/domain nhưng để nguyên marker “No product idea” ở conversation. Resume phải ưu tiên hồ sơ có nội dung thực tế, không coi marker setup là yêu cầu reset. Đây là hạn chế còn thấy dù skill yêu cầu ghi ý tưởng một lần; không đánh đồng hướng dẫn với bảo đảm model tuân thủ.
- Candidate context nay báo discovery.ideaRecorded, conversationIsSetupPlaceholder và pendingBusinessDraft. Đây là sửa controller có regression từ artifact quan sát được, không sửa tay transcript. Draft bằng domain đã lưu không bị gắn pending; draft khác vẫn chưa được coi là validated. Phần bổ sung context được kiểm bằng fixture sau live runs, chưa gọi thêm model để kiểm chứng model sẽ tuân thủ các cờ này.
- Draft follow-up Codex có đúng dữ kiện mới nhưng gán lại nghĩa của một số fact ID: F-02 cũ là khảo sát workspace, F-02 mới là quy trình đặt qua chat, khảo sát chuyển sang F-03. Schema validation không phát hiện độ ổn định ngữ nghĩa của ID. Vì draft chưa domain save nên không ghi đè domain cũ; vẫn cần đối chiếu ID trước khi chấp nhận. Không tính “JSON hợp lệ” là bảo đảm không mất nghĩa.

## Chi phí kiểm thử và bằng chứng

Đã dùng 4 lượt Hydrogen: 3 lượt headless không hoàn tất và 1 lượt ACP thành công. Không dùng Carbon/Neon/Claude. Codex gồm lượt đầu và lượt tiếp tục đọc durable context. Không suy ra tỷ lệ thành công thống kê hoặc chi phí tiền từ số lượt này.

Raw log, permission requests và artifact được giữ trong reports và .cache cục bộ, bị Git ignore. Báo cáo public chỉ ghi phạm vi và kết quả; không công bố raw account/conversation inventory. Candidate không được publish npm tự động trong kiểm thử này.

Controller regression cuối: 131/131 PASS; package smoke PASS; core whitelist giữ 20 file. Hai regression mới bao phủ permission/discovery context. Các test fixture tách biệt với live-provider outcomes bên trên. Xem [README](../README.md) để bắt đầu và [nghiên cứu](RESEARCH.md) cho lịch sử bằng chứng.
