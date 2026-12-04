# Xem, sửa và xóa sân Admin — 03/12/2026

## Phạm vi và file thay đổi

Đã đọc đầy đủ AGENTS.md và COURT_MANAGEMENT_TASK.md. Triển khai trực tiếp tại C:\xampp\htdocs\badminton-management. Không đổi schema, credential, cổng hoặc cấu hình XAMPP; không commit/push. Ba sân MySQL hiện có được giữ nguyên.

API mới (mỗi chức năng một file):

- backend/api/get_court_detail.php
- backend/api/update_court.php
- backend/api/delete_court.php

Helper nhỏ: backend/config/court_helpers.php (Session, phân quyền, JSON, ID, SELECT và dọn ảnh). Kết nối PDO vẫn chỉ ở backend/config/database.php, lấy biến $conn. Không thêm router/controller/service/repository.

Frontend sửa: frontend/admin/courts.html; frontend/assets/css/admin.css; frontend/assets/js/admin/courts.js; frontend/assets/js/admin/management.js; frontend/assets/js/api.js; frontend/assets/js/app.js (chỉ phiên bản import module sân).

Tài liệu/kiểm thử sửa: postman/login.postman_collection.json; README.md; backend/README.md; VERIFICATION.md. Tài liệu này được tạo mới.

## API

Base URL: http://localhost:9000/badminton-management/backend/api/

| Method | Endpoint | Request |
|---|---|---|
| GET | get_court_detail.php?id={{court_test_id}} | Không body |
| POST | update_court.php | multipart/form-data |
| DELETE | delete_court.php?id={{court_test_id}} | Không body |

Đăng nhập bằng POST login.php, Content-Type: application/json, body {"email":"<email Admin thử>","password":"<mật khẩu>"}; giữ Cookie Jar và cùng hostname. Không lấy ID=1 làm sân thử mặc định để sửa/xóa.

Header của POST/DELETE: X-Requested-With: XMLHttpRequest. Trình duyệt gửi credentials: same-origin. Nếu gửi Origin/Referer thì phải cùng scheme/hostname/port; Sec-Fetch-Site chỉ chấp nhận same-origin hoặc none. Không bật CORS. Postman không gửi Origin vẫn phải có custom header.

Form-data sửa gồm id, court_code (1–20 ký tự), court_name (1–100 ký tự), court_type (standard/premium), price (chuỗi 0–9999999999.99, tối đa hai số lẻ), description (tùy chọn, tối đa 65535 byte UTF-8), status (active/maintenance/inactive), image (File tùy chọn). Để Postman tự tạo Content-Type/boundary. Bỏ image nếu giữ ảnh cũ. created_at/updated_at không được dùng làm dữ liệu UPDATE.

JSON trả success, message tiếng Việt và data khi đọc/sửa. ID là số nguyên, price từ MySQL là chuỗi DECIMAL. GET trả đủ 10 trường. UPDATE trả lại sân mới nhất, kể cả cập nhật không thay đổi giá trị. DELETE trả success=true sau commit.

| HTTP | Ý nghĩa |
|---|---|
| 200 | Thành công |
| 400 | ID hoặc dữ liệu không hợp lệ |
| 401 | Chưa có phiên hoặc user đã mất |
| 403 | Sai quyền/trạng thái hoặc nguồn request/CSRF |
| 404 | Sân không tồn tại |
| 405 | Sai method, có Allow |
| 409 | Trùng mã hoặc sân có dữ liệu liên quan |
| 413 | Ảnh/request quá lớn |
| 415 | Sai Content-Type hoặc nội dung/định dạng ảnh |
| 500 | Lỗi hệ thống được che; chi tiết an toàn ghi log |

Mỗi request kiểm tra lại role/status trong MySQL bằng user_id từ PHP Session hiện có; không tin quyền hoặc identity trong form/LocalStorage. Chỉ Admin active được phép. Staff/Customer và Admin inactive/blocked bị từ chối.

Ảnh dùng cùng quy trình như create_court.php: JPG/JPEG/PNG/WEBP, MIME finfo + getimagesize + extension, tên court_<32 hex>, tối đa 5 MiB và giới hạn PHP hiện có, request tối đa 6 MiB. Không đổi php.ini. backend/uploads/.htaccess hiện có tiếp tục chặn thực thi script. Chỉ đường dẫn ảnh được lưu DB; không nhận đường dẫn ảnh cũ từ frontend.

UPDATE dùng transaction/khóa bản ghi, kiểm tra trùng mã khác ID và bắt UNIQUE 1062. Nếu lỗi DB, rollback và dọn đúng ảnh mới. Chỉ sau commit mới dọn ảnh cũ, chỉ tên upload của hệ thống nằm đúng realpath backend/uploads/courts và không còn sân nào sử dụng. Không xóa ảnh mặc định, symlink hoặc đường dẫn bên ngoài. Dọn ảnh lỗi được log, không đảo trạng thái thành công DB.

DELETE khóa bản ghi, đọc metadata FK tham chiếu courts (kể cả court_code) và cột court_id trong schema hiện hành. Nếu có bản ghi liên quan, trả 409 trước khi DELETE, kể cả FK có CASCADE. Bắt thêm lỗi ràng buộc MySQL. Không xóa dây chuyền và không tự đổi status. Không tạo bảng đặt sân để kiểm tra. Schema thật hiện chỉ có users/courts.

Frontend có ba nút màu xanh dương/vàng/đỏ với icon; modal tĩnh nằm trong HTML, CSS riêng, logic nằm trong JS. Xem/Sửa luôn lấy chi tiết mới từ API. Sau response sửa/xóa thành công, UI cập nhật và gọi lại get_courts.php; giữ tìm kiếm, trạng thái, loại sân và trang hợp lệ. Thống kê tính từ danh sách MySQL. Không xóa hàng trước response thành công. Nếu refresh lỗi sau ghi, báo rõ thao tác đã lưu để tránh gửi ghi lại. Hủy xóa không gọi API.

## Chạy Postman

1. Import lại postman/login.postman_collection.json. Giữ nguyên 23 request auth cũ và folder 24. Folder mới **25 - Xem, sửa, xóa sân (chạy riêng, tạo và dọn sân thử)** có 39 request.
2. Điền court_admin_email/password, court_staff_email/password, court_customer_email/password bằng tài khoản thử hiện có; không lưu secret trong collection chia sẻ.
3. Đặt run_court_management_tests=true và chỉ chạy folder 25 theo thứ tự, Cookie Jar bật. Mặc định false để không vô tình ghi dữ liệu.
4. Folder tạo hai sân TEST_* qua create_court.php, lấy ID động, xem/sửa/trùng mã/validation/CSRF/method/phân quyền, đăng nhập lại Admin rồi xóa đúng hai sân đó. Không lấy ID có sẵn làm fixture. Nếu dừng giữa chừng, kiểm tra đúng ID sân TEST_* trước khi dọn bằng UI/API.
5. Request 16: chọn một ảnh hợp lệ tại image, rồi đặt court_update_image_enabled=true. Request 17 xác nhận giữ ảnh. Không chọn ảnh thì giữ false; request bị bỏ qua không được tính là đã kiểm thử.
6. Để thử ảnh sai/ảnh trên 5 MiB: nhân bản request sửa và chọn file tương ứng, kỳ vọng 415/413. Để thử 409 lịch sử trên MySQL, chỉ dùng sân thử có dữ liệu liên quan được cho phép; hiện chưa có bảng đặt sân nên không tạo bảng để làm test.
7. Giao diện: thử Hủy xóa, xem/sửa sân vừa thêm, refresh, tìm kiếm/lọc/phân trang và thống kê. Tắt run_court_management_tests sau khi xong.

## Kết quả thực tế và giới hạn

- 4/4 file PHP mới qua php -l; 4/4 file JavaScript sửa qua node --check (chỉ công cụ kiểm tra, website không cần Node).
- Apache thật port 9000: 6/6 kiểm tra HTTP đúng: ba API trả 401 khi không phiên, cả ba trả 405 với method sai. JSON tiếng Việt đúng và không lộ SQL.
- MySQL thật port 3307: đọc metadata hai bảng; courts khớp tài liệu. Helper đọc được chi tiết sân và price là chuỗi DECIMAL. 4 truy vấn SQL được native PREPARE thành công (không EXECUTE UPDATE/DELETE). Không có bảng/cột liên quan để kiểm thử lịch sử thật.
- 98/98 kiểm thử HTTP API trong môi trường PHP Session + SQLite biệt lập đạt, gồm xem/sửa/xóa, no-op, trùng mã, ba vai trò, quyền bị thu hồi, inactive/blocked, CSRF, ID/Unicode/TEXT/DECIMAL, PNG/JPEG/WEBP, giữ/thay ảnh, ảnh giả, file script, quá dung lượng, rollback/dọn ảnh khi lỗi DB, chặn lịch sử theo id và court_code, giữ ảnh dùng chung/mặc định/ngoài thư mục. Bản endpoint và helper là bản sao byte-for-byte của code triển khai. Chỉ database.php fixture khác: SQLite và adapter bỏ FOR UPDATE, ánh xạ metadata/UNIQUE, chèn lỗi DB cho kiểm thử. Các kết quả này không chứng minh khóa/tranh chấp MySQL hoặc luồng đăng nhập MySQL thật.
- Trình duyệt thật trên fixture: thêm sân bằng form cũ, đủ ba nút ngay sau thêm; Xem chỉ đọc, nhãn Việt/tiền/ngày; Sửa tự điền, giá âm giữ form, lưu tên/loại/status và ảnh PNG; xem lại có ảnh; tìm kiếm/lọc được giữ sau sửa; Hủy xóa giữ sân; refresh giữ dữ liệu; chuỗi HTML trong mô tả hiển thị như văn bản. Tab sạch của bản cuối không ghi nhận lỗi/cảnh báo console. Modal ở viewport 390px có bề rộng ~358px, documentWidth=390px; đã khôi phục viewport mặc định.
- Chưa xác nhận thao tác xóa thành công bằng nút trong trình duyệt; DELETE thành công đã được chạy bằng HTTP fixture. Chưa kiểm thử phân trang nhiều trang/thiết bị thật hoặc request cạnh tranh MySQL.
- Chưa chạy collection bằng ứng dụng Postman. Các script Collection được kiểm tra cú pháp và giữ nguyên các request cũ.
- Chưa có tài khoản thử Admin/Staff/Customer và chưa nhận quyền tạo sân tạm trong MySQL: chưa chạy đăng nhập và sửa/xóa thành công trên MySQL thật. Không giả phiên hoặc đổi mật khẩu để vượt kiểm tra này; không tự tạo/seed dữ liệu thật.

SHA-256 dữ liệu ba sân hiện có: ec9a5370555ff2801055c50ca99433bb330af97077be1e8a82574d1a6cdfb999. Schema và dữ liệu được đối chiếu lại khi kết thúc. File auth/create/list/config DB, AGENTS.md và COURT_MANAGEMENT_TASK.md được kiểm tra hash giữ nguyên so với trước triển khai.

Kiểm tra cuối: 47/47 đối chiếu file triển khai, cú pháp, template không trùng ID, bảo toàn các file được giữ nguyên và checksum MySQL đạt; 101 script Postman hợp lệ về cú pháp. git diff --check trong phạm vi thay đổi không phát hiện lỗi whitespace.
