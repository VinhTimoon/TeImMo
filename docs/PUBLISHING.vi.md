# Công bố TeImMo lên GitHub

Đây là hướng dẫn cho chủ repo. Người dùng mới đọc [hướng dẫn sử dụng](USER-GUIDE.vi.md). Phạm vi phát hành đề xuất: **0.7.7 — beta có giám sát**, chưa phải stable cho mọi môi trường.

## 1. Xác định nội dung công khai

Đưa lên: mã nguồn, test cần cho regression, scripts, workflow CI, docs, README, package.json/lockfile, LICENSE và NOTICE. Không xóa test chỉ để repo ngắn hơn: đây là bộ kiểm chứng cho người đóng góp.

Không đưa lên: `.harness`, `.cache`, `node_modules`, `examples` chứa thử nghiệm local, `reports`, login store, token, `.env`, prompt/log riêng hoặc archive thử. Các thư mục này bị ignore; ignore không có nghĩa nội dung đã được xóa khỏi máy hoặc khỏi Git history cũ. Không dùng `git add -f` để đưa chúng vào.

TeImMo dùng Apache-2.0, cc-sdd giữ MIT. Giữ LICENSE, NOTICE và license của upstream. Public GitHub và publish npm là hai bước khác nhau. Hiện maintainer đã cho phép phát hành npm, xem [quy trình npm](NPM-PUBLISHING.vi.md); không tự động publish chỉ vì có commit mới trên main.

## 2. Chuẩn bị repo GitHub thật

Tạo repository của bạn, ví dụ tên `TeImMo`. Nếu push checkout hiện tại lần đầu, chọn repo trống, không sinh thêm README/LICENSE để tránh hai lịch sử ban đầu. Thay `YOUR_REPOSITORY_URL` trong README và hướng dẫn clone bằng URL repo thật. Có thể bổ sung metadata `repository`, `bugs`, `homepage` vào package.json sau khi biết URL. Không điền tên tài khoản phỏng đoán.

ZIP nguồn sạch được chuẩn bị local chỉ chứa file ứng viên Git-visible; kiểm tra danh sách bên trong trước khi gửi. Không nén và upload toàn bộ thư mục máy local: các thư mục bị Git ignore vẫn có thể bị phần mềm nén đưa vào. Giải nén source ZIP vào một thư mục mới rồi `git init` nếu không dùng checkout gốc.

## 3. Kiểm tra trước khi đưa lên

Cần Node 22+, npm, Git, Python 3.12 cho bộ contributor test:

```sh
npm ci
npm test
npm run check:release
npm run test:oracle
npm run test:package
git status --short
git ls-files --cached --others --exclude-standard
```

`check:release` kiểm tra file, link, metadata và một số pattern credential; nó không phải chứng nhận không có secret. Đọc nội dung sẽ công bố. `test:package` đóng gói và cài prefix tạm, chạy fixture hai task/dashboard, không gọi model và không cài global. Prefix/workspace tạm được tự dọn. Test live provider là bằng chứng riêng, dùng tài khoản/quota riêng; không yêu cầu chúng trong CI công khai.

## 4. Xem staged diff rồi mới commit/push

Các lệnh dưới do bạn thực hiện khi đã sẵn sàng, không được chạy tự động trong bước chuẩn bị local:

```sh
git add .
git diff --cached --stat
git diff --cached --check
git diff --cached
```

Xem hết staged diff, đặc biệt file lạ, đường dẫn máy, dữ liệu cá nhân, credential và license. Sau đó:

```sh
git commit -m "Prepare TeImMo 0.7.7 supervised beta"
git branch -M main
git remote add origin YOUR_REPOSITORY_URL
git push -u origin main
```

Nếu đã có `origin`, kiểm tra `git remote -v` và dùng remote đúng thay vì chạy lại `remote add`. Không force push một cách máy móc. Nếu từng đưa secret vào commit, ignore/xóa file ở commit sau không loại secret khỏi lịch sử: xử lý credential và history riêng trước khi public.

## 5. Kiểm tra trên GitHub

Mở Actions → **Verify package**. Matrix đã cấu hình Windows/macOS/Linux × Node 22/24, Python 3.12. Có workflow không đồng nghĩa CI đã xanh: chờ kết quả thật, sửa lỗi nếu có và ghi rõ OS/version nào còn chưa qualify. Không suy rộng native sandbox Windows sang mọi runner.

Bật Issues và private vulnerability reporting nếu repo hỗ trợ. Cập nhật SECURITY khi có kênh báo lỗi riêng. Yêu cầu issue cung cấp phiên bản, OS, lệnh tái hiện và log đã khử dữ liệu; không yêu cầu token hoặc toàn bộ checkpoint riêng.

Sau khi kiểm tra commit/CI, có thể tạo GitHub Release với tag `v0.7.7-beta.1`, bật **pre-release**. Package version vẫn là 0.7.7; tag GitHub này không có nghĩa đã publish npm. Phát hành npm là bước riêng cần kiểm tra tên package, quyền và nội dung archive.

## 6. Mô tả release gợi ý

> TeImMo — The Immortal Moon 0.7.7 is a supervised development beta: eight project skills, durable business context, bounded task/repair loops, frozen acceptance checks, separate reviews and visible checkpoints. Codex and Antigravity are the primary tested agents. Codex native workspace is opt-in and host-specific; Antigravity uses the proposal adapter. Apache-2.0; bundled cc-sdd retains MIT. See versioned validation for measured results and open limits.

Đặt link đến README, USER-GUIDE và [validation mới nhất](VALIDATION-v0.7.7.md). Nêu rõ menu registry đã kiểm chứng nhưng thao tác GUI chưa được test trực quan; database/HA pilot là workload riêng, không phải tính năng HA production tích hợp. Không dùng tuyên bố “hơn mọi harness”, “không cần can thiệp” hoặc “mọi agent đã native qualify”.

Các báo cáo validation cũ được giữ làm lịch sử theo phiên bản, kể cả BLOCKED. Mã, test và giới hạn công khai giúp người khác đánh giá và tái hiện; raw log/caches local không phải tài liệu phải gửi kèm.
