# Thêm sân cầu lông dành cho Admin — 02/12/2026

## API và dữ liệu

- POST `http://localhost:9000/badminton-management/backend/api/create_court.php`.
- Header bắt buộc: `X-Requested-With: XMLHttpRequest`.
- Body **form-data**; để Postman/trình duyệt tự tạo Content-Type và boundary.
- Đăng nhập qua login.php trước; bật Cookie Jar, giữ cùng hostname (localhost hoặc 127.0.0.1).
- Chỉ tài khoản có role=admin và status=active được lấy lại từ MySQL mới được phép. Không tin role/user_id gửi trong form hoặc role cũ trong Session.
- Bảng courts đang có được sử dụng nguyên trạng. Không có SQL tạo/sửa bảng, seed hoặc migration.

| Key | Type | Ví dụ |
|---|---|---|
| court_code | Text | SAN_TEST01 |
| court_name | Text | Sân kiểm thử 01 |
| court_type | Text | standard hoặc premium |
| price | Text | 80000 hoặc 80000.25 |
| image | File | Không bắt buộc; JPG/JPEG/PNG/WEBP, tối đa 5 MiB |
| description | Text | Không bắt buộc; tối đa 65535 byte UTF-8 |
| status | Text | active, maintenance, inactive; bỏ trường để dùng active |

Mã được trim và chuyển thành chữ hoa, tối đa 20 ký tự; tên tối đa 100 ký tự Unicode. Giá dùng chuỗi thập phân không âm, tối đa hai số lẻ, tối đa 9999999999.99. Không dùng dấu phân nhóm hoặc ký pháp khoa học. Mô tả trống và ảnh không có lưu NULL. Request của chức năng giới hạn 6 MiB để chứa ảnh 5 MiB cùng thông tin sân.

Thành công HTTP 201: `{ "success": true, "message": "Thêm sân cầu lông thành công!", "data": { ... } }`. Data gồm id, court_code, court_name, court_type, price (chuỗi hai số thập phân), image, description, status.

| HTTP | Ý nghĩa |
|---|---|
| 400 | Dữ liệu/form/upload không hợp lệ |
| 401 | Chưa đăng nhập hoặc tài khoản trong phiên không tồn tại |
| 403 | Sai quyền/trạng thái hoặc request chống CSRF không hợp lệ |
| 405 | Method khác POST; có Allow: POST |
| 409 | Mã sân đã tồn tại. |
| 413 | Ảnh/request vượt giới hạn |
| 415 | Sai Content-Type hoặc ảnh không hợp lệ |
| 500 | Lỗi hệ thống được che; không trả SQL/stack trace |

API kiểm tra MIME thực bằng finfo, getimagesize và phần mở rộng phù hợp; không tin MIME client gửi. Ảnh dùng tên ngẫu nhiên và đường dẫn tương đối `backend/uploads/courts/court_<32 ký tự hex>.<jpg|png|webp>`. Dùng move_uploaded_file. Nếu ghi DB/đọc lại/commit thất bại, transaction rollback và ảnh vừa lưu được xóa; không xóa ảnh cũ. UNIQUE court_code xử lý cả request cạnh tranh.

`backend/uploads/.htaccess` tắt liệt kê thư mục và handler thực thi, chỉ cho phục vụ tên ảnh hợp lệ, thêm nosniff. Apache hiện cho phép AllowOverride All. Không sửa cấu hình Apache/php.ini/XAMPP toàn máy.

## Dùng collection hiện có

1. Import lại `postman/login.postman_collection.json`. 23 request cũ được giữ nguyên. Collection có thêm folder **24 - Thêm sân cầu lông (chạy riêng, bật biến)** gồm 30 request thêm/đọc sân.
2. Điền các biến court_admin_email/password, court_staff_email/password, court_customer_email/password bằng tài khoản thử đã tồn tại. Không ghi mật khẩu thật vào file collection chia sẻ.
3. Đặt run_create_court_tests=true, bật Cookie Jar và chỉ chạy folder 24 theo thứ tự. Mặc định false nên các request mới bị bỏ qua khi chạy collection cũ.
4. Folder đăng nhập Admin rồi thử thêm sân, trùng mã, validation, CSRF/method. Folder sau đăng nhập Staff/Customer để kiểm tra 403, logout rồi thử 401.
5. Request 04: chọn ảnh hợp lệ tại image, rồi bật court_valid_image_enabled=true. Request 14: chọn file sai định dạng rồi bật court_invalid_image_enabled=true. Request 15: chọn ảnh trên 5 MiB rồi bật court_big_image_enabled=true. Chưa chọn file thì giữ cờ false để bỏ qua; không coi request bị bỏ qua là đã kiểm thử.
6. Mỗi lần chạy tạo ít nhất một sân thật khi Admin hợp lệ; có ảnh sẽ thêm một sân nữa. Mã được sinh theo thời gian để tránh đụng dữ liệu. Không xóa/sửa dữ liệu có sẵn để chạy test. Tắt run_create_court_tests khi hoàn tất.

Cơ chế bỏ qua dùng [pm.execution.skipRequest trong Pre-request Script](https://learning.postman.com/docs/tests-and-scripts/write-scripts/postman-sandbox-reference/pm-execution/).

## Frontend và giới hạn phạm vi

Admin mở `frontend/admin/courts.html`, bấm Thêm sân. Modal dùng các class/layout hiện có; gửi FormData qua adapter chung, khóa submit trong lúc gửi, giữ form khi lỗi, hiển thị lỗi bằng textContent và reset/đóng khi thành công. Bảng thêm hàng từ response API, hỗ trợ tìm mã sân và hiển thị đường dẫn ảnh đúng. Hàng thật không có thao tác xem/sửa/xóa mẫu.

Đã bổ sung GET backend/api/get_courts.php theo yêu cầu sửa việc mất sân khi tải lại. Trang quản lý sân Admin chỉ dùng danh sách MySQL khi mở trang và tải lại, không trộn mock. Sau khi tạo thành công, cập nhật hàng đã lưu rồi tải danh sách qua API. Không dùng LocalStorage hoặc fallback mock; lỗi danh sách được hiển thị. Không triển khai sửa/xóa sân hoặc thay đổi nguồn dữ liệu của các module khác, USE_MOCK_DATA toàn cục hay CSS.

## File đã tạo và chỉnh sửa

Tạo mới:

- backend/api/create_court.php — toàn bộ API thêm sân.
- backend/api/get_courts.php — API GET đọc các sân đã lưu cho Admin active.
- backend/uploads/.htaccess — bảo vệ thư mục upload; tạo sẵn uploads/courts rỗng.
- postman/CREATE_COURT_TESTS.md — contract, hướng dẫn và kết quả kiểm tra.

Chỉnh sửa:

- frontend/assets/js/api.js — action court.create dùng Fetch FormData thật.
- frontend/assets/js/admin/management.js — modal, validation và hiển thị response trong bảng.
- frontend/assets/js/app.js — phiên bản import module quản lý.
- frontend/admin/courts.html — phiên bản module trang quản lý sân.
- postman/login.postman_collection.json — thêm 30 request thêm/đọc sân, giữ nguyên 23 request cũ.
- README.md, backend/README.md, VERIFICATION.md — hướng dẫn, hiện trạng và kết quả.

## Kết quả xác minh trong nhiệm vụ này

- Schema courts thực tế khớp SQL người dùng cung cấp; PDO là $conn. PHP 8.2.12, MariaDB 10.4.32, upload/post limit hiện 40M, fileinfo có sẵn.
- 57/57 kiểm thử HTTP của API trong môi trường PHP Session + SQLite biệt lập đạt. File endpoint trùng SHA-256 với bản triển khai; chỉ config DB fixture khác để cô lập dữ liệu và ánh xạ kiểu/lỗi UNIQUE của driver. Gồm ba quyền, admin inactive/blocked, role giả, thu hồi quyền, validation Unicode/TEXT/DECIMAL, PNG/JPEG/WEBP, giới hạn ảnh, lỗi DB, rollback và dọn ảnh.
- Nhánh tranh chấp UNIQUE được mô phỏng trong fixture; không báo là đã chạy hai INSERT đồng thời trên MySQL thật.
- 41/41 kiểm thử JavaScript đạt với adapter/form/bảng thực tế và HTTP/DOM mô phỏng: endpoint/cookie/boundary, không fallback mock, lỗi, chống submit lặp, reset, mapping ENUM, ảnh, escape, tìm mã và hồi quy auth.
- Apache thật: GET API 405; POST không phiên 401; thư mục upload và tên script bị chặn 403; HTML/module mới trả 200. Bổ sung kiểm tra ảnh PNG thực được phục vụ nguyên byte với nosniff (200) và file PHP probe thực bị chặn (403); tổng 8 kiểm tra HTTP Apache. Hai file probe vừa tạo được xóa ngay sau kiểm tra, uploads/courts trở lại rỗng. Các kiểm tra này không ghi MySQL; courts vẫn 0 dòng, users vẫn 23 dòng, schema courts khớp trước/sau.
- Chưa chạy collection bằng ứng dụng Postman. Chưa tạo sân thành công qua phiên Admin thật trên Apache/MySQL; chưa được cung cấp thông tin đăng nhập Admin để thực hiện luồng đó.
- Kiểm tra Chrome bị công cụ Computer Use dừng do không xác định chắc URL hiện tại; không báo là đã kiểm thử giao diện trực tiếp trong trình duyệt.
- Không tạo/sửa/xóa tài khoản, không thay đổi schema hoặc cấu hình kết nối. Không commit/push.

## Xác minh sửa tải lại trang — 02/12/2026

- Nguyên nhân: tạo sân đã commit vào MySQL, nhưng danh sách cũ khởi tạo từ MockService và chỉ giữ hàng mới trong bộ nhớ trang. Đã xác nhận MySQL thực có hai sân người dùng tạo; không mất bản ghi.
- 20 kiểm tra endpoint GET bằng CLI với Session thử biệt lập đạt: method, chưa đăng nhập, sai role, inactive/blocked, role cũ, bảng trống và lỗi DB. Trong đó đọc MySQL thật nhiều lần trả đúng hai sân đã lưu và từ chối staff/customer; không thay đổi bản ghi/schema. Endpoint nguyên bản, chỉ config DB/session thử nằm ngoài dự án. Không coi đây là đăng nhập Admin trên trình duyệt thật.
- 53 kiểm tra JavaScript với HTTP/DOM mô phỏng đạt, gồm tải ban đầu/tải lại từ danh sách SQL, thêm rồi tải lại danh sách, bảng trống, không trộn mock, không ghi Storage, xử lý lỗi và hồi quy adapter/form tạo sân.
- Collection hiện 53 request: 23 request auth ban đầu giữ nguyên, 30 request trong folder thêm/đọc sân. GET sau create xác nhận mã vừa lưu vẫn có trong danh sách. Thêm GET 403 cho staff/customer, GET 401 sau logout, POST danh sách 405. Chưa chạy collection bằng ứng dụng Postman.
