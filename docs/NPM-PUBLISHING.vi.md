# Phát hành TeImMo lên npm

Gói: `teimmo`, registry: `https://registry.npmjs.org/`, CLI: `teimmo` và alias `sddh`. Phiên bản đầu tiên dự kiến 0.7.7, tag `latest`, trạng thái beta có giám sát ghi trong README. Tag latest giúp `npm i -g teimmo` chọn đúng bản; nó không phải cam kết production stable.

## Đăng nhập

Maintainer chạy trong terminal của tài khoản Windows đang dùng:

```sh
npm login --registry=https://registry.npmjs.org
npm whoami --registry=https://registry.npmjs.org
```

Hoàn tất đăng nhập và xác thực trên trang npm mà CLI cung cấp. Không gửi mật khẩu, token, mã khôi phục hoặc nội dung `.npmrc` vào chat/issue. Repo ignore `.npmrc` và kiểm tra một số pattern credential; credentials vẫn thuộc login store của npm. Nếu yêu cầu xác thực publish riêng, hoàn tất đúng yêu cầu npm, không tắt 2FA để né bước này.

## Chuẩn bị artifact cố định

```sh
npm ci
npm test
npm run check:release
npm run test:oracle
npm run test:package
npm pack --ignore-scripts --json --pack-destination reports
```

Xem manifest từ pack: chỉ có CLI, runtime modules, dashboard, hỗ trợ skill, runner evidence Python, README, LICENSE, NOTICE và package metadata. Không có docs nghiên cứu, test, scripts contributor, cc-sdd, legacy, node_modules, `.git`, `.harness`, `.cache`, `.env`, `.npmrc`, reports hoặc project thử. Smoke kiểm tra whitelist chính xác, từ chối mọi file ngoài danh sách core. Source GitHub vẫn giữ tài liệu và bộ test; cc-sdd chỉ là devDependency cho legacy source.

Smoke cài vào prefix tạm, chạy cả hai executable shim `teimmo`/`sddh`, chạy fixture hai task đến PASS và kiểm tra dashboard. Prefix/workspace được tự dọn. Không dùng `npm i -g` trên máy maintainer để thử. Ghi SHA/integrity của archive đã kiểm chứng; publish đúng archive đó, tránh pack lại một source đã thay đổi sau khi test.

Commit/push thay đổi phát hành và chờ đúng commit CI xanh trước khi publish. Giữ nhận định fixture/live agent tách biệt; đăng nhập npm không cần gọi Codex hoặc Antigravity và không tiêu quota model.

## Publish

Chỉ sau khi đã được chủ package cho phép và hoàn tất các kiểm tra:

```sh
npm publish ./reports/teimmo-0.7.7.tgz --ignore-scripts --access public --tag latest --registry=https://registry.npmjs.org
```

Nếu npm yêu cầu OTP hoặc xác thực web, xử lý theo phiên publish cụ thể. Không lưu OTP vào file source hoặc commit. Tên package có thể không khả dụng dù registry trước đó trả 404; nếu bị từ chối quyền/tên, xử lý nguyên nhân thật, không publish dưới tên khác khi chưa có quyết định.

Một version đã publish không được tái sử dụng. Nếu phát hiện lỗi sau phát hành, tạo version mới và validation tương ứng, không cố ghi đè 0.7.7. Không tự động unpublish một bản người khác có thể đang dùng.

## Kiểm chứng sau publish

```sh
npm view teimmo@0.7.7 version dist.integrity repository.url --json
npm dist-tag ls teimmo
```

So sánh registry integrity với archive đã test. Tải và cài **từ registry** vào prefix tạm mới (không dùng tarball local hoặc cache prefix cũ), chạy CLI shim, skill install và fixture acceptance lại. Chỉ báo “đã publish” khi registry có đúng version và cài lại thành công. Nếu chưa đăng nhập hoặc publish còn chờ xác thực, báo trạng thái đang chờ; README hướng dẫn cài đặt không phải bằng chứng phát hành thành công.

Người dùng sau phát hành:

```sh
npm i -g teimmo
teimmo --help
```

Cài local: `npm i -D teimmo`, gọi `npx teimmo`. CLI không đăng nhập hộ agent hoặc cài skill account-global. Xem [hướng dẫn sử dụng](USER-GUIDE.vi.md).

Nguồn chính thức: [npm login](https://docs.npmjs.com/cli/v11/commands/npm-login/), [npm publish](https://docs.npmjs.com/cli/v11/commands/npm-publish/).
