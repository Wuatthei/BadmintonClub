# Backend PHP

Tất cả API PHP nằm trong `backend/api/`, mỗi API một file riêng biệt. Tất cả cấu hình backend nằm trong `backend/config/`. Không tạo thư mục API ở gốc dự án hoặc API trùng lặp.

```text
backend/
├── api/
│   ├── register.php
│   ├── login.php
│   ├── create_court.php
│   ├── get_courts.php
│   ├── logout.php
│   └── test_connection.php
├── config/
│   └── database.php
└── README.md
```

- Đăng ký: POST `http://localhost:9000/badminton-management/backend/api/register.php`, Content-Type `application/json`.
- Dùng chung `backend/config/database.php` để kết nối PDO/MySQL. Trong API dùng `require_once __DIR__ . '/../config/database.php';`.
- `test_connection.php` là công cụ kiểm tra kết nối đã có.
- Đăng nhập: POST `http://localhost:9000/badminton-management/backend/api/login.php`, body JSON gồm email/password.
- Đọc phiên cho các trang sau đăng nhập: cùng login.php, POST `{ "action": "session" }`. Danh tính/role được kiểm tra lại trong MySQL; không thêm API phiên riêng.
- Session ID được tạo lại khi đăng nhập, cookie HttpOnly/SameSite=Lax/Secure theo HTTPS. Không lưu mật khẩu hoặc hash vào session.
- Đăng xuất: POST `http://localhost:9000/badminton-management/backend/api/logout.php`, header `X-Requested-With: XMLHttpRequest`, không body. Hủy toàn bộ Session và cookie; không truy vấn MySQL, không kiểm tra role.
- Kiểm tra Origin/Referer/Sec-Fetch-Site chống request khác nguồn; Postman không gửi Origin vẫn cần header tùy chỉnh. Sai nguồn/thiếu header trả 403; sai method 405; lỗi hệ thống 500.
- Backend đã có đăng ký/đăng nhập/đăng xuất; không triển khai khôi phục hoặc đổi mật khẩu trong nhiệm vụ này.

Xem `../postman/REGISTER_TESTS.md`, `../postman/LOGIN_TESTS.md`, `../postman/LOGOUT_TESTS.md` và `../VERIFICATION.md` để kiểm thử; không thay đổi cấu trúc bảng MySQL hoặc giao diện frontend khi điều chỉnh đường dẫn.

Đăng nhập hỗ trợ ba vai trò theo MySQL: admin → frontend/admin/dashboard.html; staff → frontend/staff/dashboard.html; customer → frontend/customer/courts.html. Đọc lại Session cũng chấp nhận staff. Không hardcode tài khoản, không thay đổi đăng ký hoặc logout.

## Thêm sân Admin

POST `backend/api/create_court.php`, multipart/form-data và `X-Requested-With: XMLHttpRequest`, cookie PHP Session. Dùng $conn từ cấu hình PDO hiện có; lấy lại role/status của users để chỉ cho admin active INSERT courts. Trả 201 và dữ liệu sân; hỗ trợ 400/401/403/405/409/413/415/500. Toàn bộ nghiệp vụ tạo trong một file, không migration. GET get_courts.php đọc danh sách đã lưu cho Admin active.

Ảnh tùy chọn tối đa 5 MiB tại uploads/courts, đường dẫn tương đối lưu DB; thư mục tự tạo khi cần. uploads/.htaccess chỉ phục vụ ảnh do API đặt tên, tắt handler thực thi và directory listing. Transaction/UNIQUE và dọn ảnh bảo vệ request thất bại. Chi tiết và giới hạn kiểm thử: [CREATE_COURT_TESTS.md](../postman/CREATE_COURT_TESTS.md).

## Danh sách sân đã lưu

GET `backend/api/get_courts.php`, cookie PHP Session; không body. 200 trả data là mảng sân từ courts, ORDER BY id DESC; 401 khi không có phiên, 403 khi không phải Admin active, 405 sai method (Allow: GET), 500 lỗi an toàn. Kiểm tra role/status lại từ users và Cache-Control: no-store, private. Không ghi MySQL. Frontend Admin dùng courts.list cho lần mở trang, tải lại và sau khi tạo; không fallback sang dữ liệu mẫu.

## Xem, sửa và xóa sân Admin — 03/12/2026

- GET `get_court_detail.php?id=<id>`: trả chi tiết sân và ngày tạo/cập nhật.
- POST `update_court.php`: multipart/form-data gồm id/court_code/court_name/court_type/price/status, description và image tùy chọn. Không chọn ảnh mới thì giữ ảnh DB. Không đổi created_at/updated_at từ client.
- DELETE `delete_court.php?id=<id>`: xóa sau xác nhận từ frontend; 409 nếu còn lịch sử hoặc tham chiếu, không cascade hay tự đổi trạng thái.

Base URL: `http://localhost:9000/badminton-management/backend/api/`. Mỗi API một file, dùng helper nhỏ `config/court_helpers.php` và PDO `$conn` từ duy nhất `config/database.php`. Helper lấy user_id từ PHP Session, kiểm tra lại users.role/status; chỉ Admin active. POST/DELETE yêu cầu `X-Requested-With: XMLHttpRequest` và kiểm tra nguồn cùng origin như cơ chế thêm sân; không mở CORS. JSON UTF-8, no-store, status 400/401/403/404/405/409/413/415/500 theo lỗi. UPDATE/DELETE có transaction, dọn ảnh sau commit; lỗi dọn ảnh chỉ ghi log. Không cần SQL/schema mới.

Hướng dẫn payload, ảnh, Collection folder 25 và giới hạn kiểm thử MySQL thật: [COURT_MANAGEMENT_TESTS.md](../postman/COURT_MANAGEMENT_TESTS.md). Các request cũ và API thêm/danh sách/auth được giữ nguyên.

## Tạo lịch đặt sân Admin — 03/12/2026

POST `create_booking.php` (JSON + `X-Requested-With: XMLHttpRequest`) dùng PHP Session Admin active để ghi bảng bookings hiện có. Server lấy giá courts.price, tự tính tiền, set confirmed/unpaid và creator từ Session; transaction khóa sân trước khi kiểm tra khoảng giờ trùng. Không sửa schema. GET `get_booking_form_data.php` cung cấp lựa chọn sân/khách hàng và GET `get_bookings.php` đồng bộ danh sách sau tạo/tải lại. Trang Admin bookings đã dùng MySQL cho luồng này; Calendar/Staff/Customer còn mock. Dịch vụ/khuyến mãi chưa áp dụng vì chưa có bảng thật. Contract, Postman và kiểm thử thực tế: [CREATE_BOOKING_TESTS.md](../postman/CREATE_BOOKING_TESTS.md).

## Sửa/xóa lịch đặt sân Admin — 03/12/2026

GET `get_booking_detail.php?id=<id>`, POST JSON `update_booking.php`, DELETE `delete_booking.php?id=<id>` là ba file riêng tại backend/api/. Chỉ Admin active, Session/CSRF như API tạo. Sửa/xóa giới hạn đơn unpaid/chưa bắt đầu, bảo vệ lịch sử và dữ liệu liên quan; sửa kiểm tra trùng (trừ chính đơn) và tính lại giá sân hiện tại. Transaction khóa sân rồi đơn, đổi sân khóa theo ID tăng dần, lỗi rollback. Frontend có ba icon xanh lá, dùng lại form HTML và thêm template xác nhận xóa; đồng bộ danh sách sau thành công. Không đổi schema. Contract, điều kiện và kết quả: [EDIT_BOOKING_TESTS.md](../postman/EDIT_BOOKING_TESTS.md).


## Thêm khách hàng Admin — 03/12/2026

POST `backend/api/create_customer.php` nhận JSON full_name, phone, email, password, confirm_password và status (mặc định active). Yêu cầu PHP Session Admin active, header X-Requested-With: XMLHttpRequest và nguồn cùng origin. Kiểm tra lại quyền trong users; role luôn customer, terms_accepted=0, ngày tạo do MySQL cấp. Không chấp nhận role/id/ngày tạo từ client; mật khẩu hash theo chính sách đăng ký, không trả password/hash. Kiểm tra trùng email/phone trên toàn bộ users và UNIQUE chống request cạnh tranh; transaction ghi/đọc lại/commit, rollback khi lỗi. Không đổi schema hoặc dữ liệu có sẵn.

GET `backend/api/get_customers.php` chỉ trả users.role=customer, mọi trạng thái, không có mật khẩu/hash. Trang Admin customers và form Thêm dùng nguồn MySQL này; lưu thành công hiện hàng mới, xóa bộ lọc đang che kết quả, sau đó tải lại danh sách. Tải lại trang không mất khách vừa tạo. Không trộn khách LocalStorage/mock và không fallback khi API lỗi. Lượt đặt đếm bookings; tổng chi tiêu cộng total_amount của đơn paid và không cancelled. Ngày đăng ký lấy created_at máy chủ.

Giữ bố cục/CSS. Form thêm có mật khẩu và xác nhận; chống gửi trùng, giữ form khi lỗi và không báo lỗi tạo lại khi ghi thành công nhưng tải danh sách thất bại. Xem chi tiết dùng dữ liệu thật đã tải. Đã bổ sung API sửa thông tin liên hệ và ngừng hoạt động; xem phần bổ sung bên dưới.

Contract, ví dụ và kết quả kiểm thử: [CREATE_CUSTOMER_TESTS.md](../postman/CREATE_CUSTOMER_TESTS.md).


## Sửa và ngừng hoạt động khách hàng Admin — 03/12/2026

GET get_customer_detail.php?id=<id> tải mới dữ liệu trước khi mở form hoặc xác nhận. POST update_customer.php nhận JSON id/full_name/phone/email/original để chỉ cập nhật thông tin liên hệ. original là bộ ba trường gốc từ GET, dùng phát hiện ghi đè thông tin đã thay đổi và trả 409. POST deactivate_customer.php nhận JSON id, chuyển active sang inactive; gửi lặp giữ inactive, tài khoản blocked trả 409. Không có API kích hoạt lại hoặc đổi mật khẩu trong phần bổ sung này.

Ba API dùng PHP Session Admin active và giới hạn target users.role=customer; POST yêu cầu header/nguồn cùng origin như API thêm. UPDATE khóa bản ghi, kiểm tra UNIQUE trên mọi tài khoản (loại chính ID đang sửa), transaction/rollback. Giữ nguyên password/role/terms_accepted/created_at, không xóa hoặc sửa lịch sử đặt sân/thanh toán. Login và đọc phiên có sẵn kiểm tra status=active nên tài khoản inactive không được đăng nhập/tiếp tục xác thực.

Các nút trong cột Thao tác giữ kiểu icon/class và gọi API thật; sửa tự điền thông tin mới nhất, ngừng có xác nhận và vô hiệu hóa khi không còn active. Chặn gửi trùng/đóng modal trong lúc ghi; chỉ áp dụng response sau server thành công rồi tải lại bảng. Lỗi tải lại sau khi lưu được báo riêng, không tự gửi lại POST. Giữ nguyên CSS và nguồn dữ liệu của các trang khác.

Contract, cách dùng và kiểm thử: [UPDATE_CUSTOMER_TESTS.md](../postman/UPDATE_CUSTOMER_TESTS.md).


## Quản lý nhân viên Admin bằng MySQL — 03/12/2026

Trang employees bỏ hai hồ sơ mẫu NV001/NV002. mock-data không sinh lại nhân viên; mock-service chỉ dọn hồ sơ khớp đồng thời mã, phone và email seed trong đúng khóa smash-club-data-v1 của LocalStorage/SessionStorage. Giữ khóa xác thực, hồ sơ nhập thủ công và nghiệp vụ khác; không xóa tài khoản users thật.

API tại backend/api: create_employee.php (POST), get_employees.php (GET), get_employee_detail.php?id=<id> (GET), update_employee.php (POST), change_employee_status.php (POST). Dùng PHP Session Admin active, CSRF cùng origin như API hiện có, JSON và PDO chung. Chỉ target staff; tạo luôn role=staff và hash mật khẩu; UNIQUE email/phone trên mọi tài khoản. Sửa liên hệ có original chống ghi đè; trạng thái nhận đích active/inactive và expected_status, idempotent, không tự mở khóa blocked. Transaction và rollback bảo toàn dữ liệu.

Frontend thêm/xem/sửa/ngừng/kích hoạt lại dùng MySQL, không trộn kho mẫu hoặc fallback khi lỗi. Giữ CSS, bố cục và các cột; trạng thái rỗng: Chưa có nhân viên nào trong hệ thống. Chức vụ hiển thị Nhân viên từ role=staff; schema chưa có vị trí chi tiết/ngày nhận việc nên không giả các giá trị đó, ngày hiển thị là created_at. Không đổi schema, mật khẩu khi sửa, tài khoản Admin/Customer, đăng ký/đăng nhập/đăng xuất hay lịch sử giao dịch.

Contract và kiểm thử: [EMPLOYEE_MANAGEMENT_TESTS.md](../postman/EMPLOYEE_MANAGEMENT_TESTS.md).


## Lịch đặt sân Admin đọc MySQL — 03/12/2026

GET backend/api/get_booking_calendar.php?date=YYYY-MM-DD dùng PHP Session Admin active. Bỏ date để xem hôm nay theo Asia/Ho_Chi_Minh. Endpoint chỉ SELECT trong cùng snapshot: toàn bộ courts (cả sân chưa có đơn, maintenance/inactive) và bookings của ngày chọn, loại cancelled, giữ các trạng thái còn lại và khách inactive trong lịch sử. Không tạo/xóa dữ liệu hoặc đổi schema.

Trang Admin booking-calendar dùng module riêng, không đọc danh sách sân/lịch từ mock hoặc Storage. Sân bên trái lấy cùng bảng courts mà quản lý sân đang ghi. Sự kiện theo court_id, booking_date, start_time/end_time; vị trí tính cả phút/giây, giữ khung 06:00–23:00 và màu trạng thái cũ. Ô đã đặt, sân không hoạt động và giờ đã qua không nhận thao tác tạo lịch. Không có sân/lịch có thông báo rỗng; lỗi API có lỗi và thử lại, không fallback mẫu.

Tự tải lại mỗi 15 giây khi tab hiển thị và khi quay về tab; tạm ngưng polling khi ẩn hoặc đang mở modal, dọn timer/listener khi rời trang. Kết quả ngày cũ không được ghi đè ngày mới. Tạo lịch dùng lại booking.form/booking.create thật, giữ ngày ô vừa chọn, cập nhật về ngày đơn vừa lưu; xem chi tiết dùng booking.detail thật. Các nghiệp vụ sửa/trạng thái/invoice mô phỏng không được gắn vào modal lịch thật.

Phạm vi đã xác nhận: chỉ lịch Admin đọc sân/đơn đã có trong MySQL; luồng đặt sân Customer và lịch Staff giữ nguyên. Các đơn Customer còn ở LocalStorage không được gộp vào lịch thật. Không xóa kho mẫu dùng chung của các trang khác hoặc tài khoản/đơn MySQL thật.

Contract và kiểm thử: [ADMIN_CALENDAR_TESTS.md](../postman/ADMIN_CALENDAR_TESTS.md).


## Hóa đơn Admin từ đặt sân — 03/12/2026

Schema mới trong database/invoices.sql được chuẩn bị riêng để duyệt/chạy một lần; ứng dụng không tự tạo bảng. Các API tại backend/api: create_invoice.php (POST booking_id, idempotent), get_invoices.php, get_invoice_detail.php?id và get_invoice_form_data.php (GET). Chỉ Admin active, POST kiểm tra CSRF cùng origin, không nhận tổng tiền/status/người lập từ client. Snapshot giá/tên/sân/khung giờ lấy từ booking đã lưu; UNIQUE booking_id chống lập trùng, transaction sân -> đơn -> hóa đơn. Không tự đánh dấu đã thanh toán nếu booking chưa paid.

Khi tạo đơn MySQL qua create_booking.php, hóa đơn được lập cùng transaction trước commit; lỗi hóa đơn rollback cả đơn. Các đơn cũ chưa có hóa đơn có thể lập bằng nút hiện có; GET chỉ đọc, không tự backfill hoặc seed dữ liệu. Đơn đã có hóa đơn không được sửa/xóa theo quy tắc quan hệ hiện có và FK RESTRICT; giữ nguyên lịch sử, mật khẩu, tài khoản. Luồng Customer mô phỏng và Staff giữ nguyên phạm vi trước.

Admin invoices dùng module/API riêng, bỏ nguồn hóa đơn mẫu. Giữ bảng/tìm/lọc/phân trang/chi tiết/in; dữ liệu rỗng/lỗi rõ ràng, không fallback. Đọc lại 15 giây khi mở tab, khi quay lại tab hoặc có tín hiệu booking/hóa đơn mới từ tab cùng origin; Storage chỉ giữ tín hiệu, không chứa danh sách/hóa đơn hay xác thực. Xác nhận đã thu tiền cho hóa đơn Admin dùng API thật confirm_invoice_payment.php; không gắn thanh toán mô phỏng cho hóa đơn thật.

Contract và kiểm thử: [ADMIN_INVOICE_TESTS.md](../postman/ADMIN_INVOICE_TESTS.md).

### Xác nhận đã thu tiền hóa đơn Admin

POST `confirm_invoice_payment.php`, JSON `{"invoice_id":123,"payment_method":"cash"}` (`cash`/`bank`), PHP Session Admin active và CSRF cùng origin. Khóa sân -> booking -> invoice; chỉ nhận đơn confirmed/in_use/completed, hóa đơn issued và booking unpaid, đối chiếu thông tin/tiền từ DB trước khi ghi. Hai UPDATE invoices.status=paid/bookings.payment_status=paid và phương thức cùng một transaction; lỗi rollback cả hai. Cả hai đã paid: 200 dữ liệu đã lưu, không đổi phương thức khi gửi lại. Trạng thái/tiền không khớp: 409. Không nhận tiền/role/status từ client, không đổi schema, không tự hoàn tiền hoặc gọi cổng ngân hàng. Chỉ Admin; Staff và payment.create mô phỏng giữ nguyên.

## Theo dõi thanh toán Admin — GET chỉ đọc

`get_payments.php` và `get_payment_detail.php?booking_id=...` dùng PHP Session Admin active, chung PDO/database.php. `payment_helpers.php` tổng hợp bookings LEFT JOIN invoices, JOIN users/courts bằng một SELECT; không tự tạo bảng payments, ghi giao dịch hoặc thay đổi trạng thái. Snapshot hóa đơn được ưu tiên cho tiền/tên; booking chưa lập hóa đơn vẫn hiện. Phát hiện lệch trạng thái/tiền/phương thức/thông tin thành Cần kiểm tra; không che lệch thành đã thanh toán. Cập nhật gần nhất lấy từ updated_at của hai bảng, không gán thành thời điểm thu tiền.

Frontend đọc lại 10 giây khi tab hiện, khi quay lại tab và nhận tín hiệu hóa đơn mới/xác nhận thu tiền; đồng bộ chi tiết đang mở. Chỉ hiển thị, không có nút hoặc API ghi trên trang này. Contract, quy tắc trạng thái và kết quả kiểm thử: [ADMIN_PAYMENTS_TESTS.md](../postman/ADMIN_PAYMENTS_TESTS.md).

## Cấp quyền đọc lịch cho Staff — 03/12/2026

GET `get_booking_calendar.php` dùng `courtRequireRoles(['admin','staff'], false, 'lịch đặt sân')`. `courtAdmin` giữ vai trò wrapper chỉ admin cho các endpoint khác. Role/status lấy lại từ users; Staff inactive/blocked hoặc đổi role không còn quyền đọc. Giữ contract ngày/courts/bookings/rules, transaction snapshot và endpoint lịch hiện có; GET lịch vẫn chỉ đọc.

Frontend Staff tái dùng module lịch Admin; xem chi tiết bằng cách đọc lại calendar theo ngày, trang quản lý đặt sân Staff hiện dùng booking.detail để thao tác. Staff hiện dùng thêm GET get_booking_form_data.php và POST create_booking.php qua courtRequireRoles(['admin','staff']), POST giữ kiểm tra nguồn/CSRF. Các API list/detail/update/delete cũng mở cho Staff ở trang quản lý đặt sân, giữ điều kiện khóa lịch sử/hóa đơn; chưa mở lập hóa đơn thủ công hoặc xác nhận thanh toán. Người tạo booking và người lập hóa đơn lấy ID Staff từ PHP Session; tiền tính tại server, transaction và rollback đơn/hóa đơn giữ nguyên. Không đổi DB/schema/auth hoặc các trang Staff khác. Chi tiết và kiểm thử: [STAFF_CALENDAR_TESTS.md](../postman/STAFF_CALENDAR_TESTS.md).

## Quản lý đặt sân Staff dùng chung endpoint — 03/12/2026

get_bookings.php/get_booking_detail.php (GET), update_booking.php (POST JSON), delete_booking.php (DELETE ?id) dùng courtRequireRoles(['admin','staff']); mutation giữ CSRF/same-origin. Chỉ đổi danh sách role được phép; quy tắc kiểm tra ngày/giờ, tính tiền DECIMAL, khóa sân/đơn, bảo vệ lịch sử và invoice/FK không đổi. Không cấp thêm quyền xem/sửa tài khoản/sân/tài chính cho Staff. Không đổi schema hoặc dữ liệu để vượt qua các điều kiện chặn.

Trang Staff gọi cùng module/API với Admin, có template xác nhận xóa và giữ form thực tế; sau ghi tải lại danh sách, lỗi không fallback mẫu. Contract và 89 HTTP/29 JavaScript checks: [STAFF_BOOKINGS_TESTS.md](../postman/STAFF_BOOKINGS_TESTS.md).

## Nhận/trả sân Staff — 04/12/2026

GET get_staff_workflow.php nhận stage check-in/check-out, trả bookings confirmed/in_use và điều kiện xử lý do server tính trong snapshot. POST check_in_booking.php/check_out_booking.php chỉ nhận booking_id; dùng courtRequireRoles(['admin','staff'], true), Session/CSRF hiện có. workflow_helpers.php dùng lại booking/invoice helpers và PDO chung, không tạo kết nối hoặc schema mới.

Nhận: khóa sân -> đơn, kiểm tra cùng ngày/chưa hết giờ/sân hoạt động và không có in_use khác rồi đổi confirmed -> in_use. Trả: chỉ in_use -> completed, reuse/create đúng một invoice cùng transaction, lỗi rollback cả trạng thái. Gửi lặp trạng thái đích trả 200 không ghi lại. Không thay giá, phí, payment_status hoặc invoice cũ; không mở endpoint trạng thái tổng quát cho phép bỏ bước. Sửa/xóa đơn có hóa đơn vẫn bị chặn như trước.

Frontend hai trang lấy hoàn toàn API thật, chỉ hiển thị tổng phí dịch vụ đã lưu; không gọi booking.transition/booking.services mô phỏng. Không có bảng dịch vụ nên chưa triển khai ghi thêm dịch vụ. Chi tiết: [STAFF_WORKFLOW_TESTS.md](../postman/STAFF_WORKFLOW_TESTS.md).

## API khách hàng dùng chung Admin/Staff — 04/12/2026

get_customers.php/get_customer_detail.php (GET), create_customer.php/update_customer.php/deactivate_customer.php (POST JSON) dùng courtRequireRoles(['admin','staff']); POST giữ kiểm tra CSRF/cùng origin. Chỉ mở role actor, không đổi customer_helpers hoặc business validation. SELECT/UPDATE target role customer, tạo cố định customer; không sửa/ngừng Admin/Staff. Mật khẩu, role, status khi sửa liên hệ, ngày đăng ký/điều khoản và dữ liệu lịch sử giữ nguyên; deactivate không xóa user, không đảo inactive sang active hoặc bỏ blocked.

Frontend Staff tái dùng admin/customers.js và ba template form/xác nhận. Không thêm API, schema hoặc nguồn dữ liệu trùng; không fallback mock khi lỗi. Contract và kiểm thử: [STAFF_CUSTOMERS_TESTS.md](../postman/STAFF_CUSTOMERS_TESTS.md).

## API xóa khỏi hàng chờ Nhận sân — 04/12/2026

POST cancel_booking.php, JSON booking_id, PHP Session Admin/Staff active và CSRF cùng origin. Dùng workflow_helpers/bookingLockForChange, khóa sân -> đơn -> hóa đơn trong transaction. Chỉ confirmed/unpaid với service_fee=discount=0; cancelled hợp lệ gửi lại trả 200. Không có giới hạn ngày để dọn đơn confirmed quá hạn chưa sử dụng. Đơn đã nhận/trả hoặc đã thanh toán bị chặn; invoice phải issued, thông tin và tiền khớp booking. Chỉ UPDATE bookings.status, giữ nguyên users/courts/invoices, không DELETE hay thay schema.

Hóa đơn chưa thu vẫn giữ issued (ENUM thực tế issued/paid), không ghi giá trị cancelled vào invoices. Payment aggregate hiện có hiển thị cancelled theo booking; confirm_invoice_payment.php từ chối đơn cancelled. Không sửa API xóa vật lý cũ. Chi tiết: [STAFF_CHECKIN_CANCEL_TESTS.md](../postman/STAFF_CHECKIN_CANCEL_TESTS.md).

## Năm API hóa đơn dùng chung Admin/Staff — 04/12/2026

get_invoices.php/get_invoice_detail.php/get_invoice_form_data.php (GET), create_invoice.php/confirm_invoice_payment.php (POST JSON) dùng courtRequireRoles(['admin','staff']). Giữ kiểm tra status/role MySQL mỗi request, CSRF/cùng origin, validation, transaction và logic tiền/snapshot hiện có. Không đổi courtAdmin toàn cục hoặc mở get_payments.php cho Staff.

Staff có quyền đọc toàn bộ hóa đơn vận hành, lập từ đơn đủ điều kiện và xác nhận đã thu đủ tiền như Admin. Ghi issued_by từ user_id phiên thật, không nhận từ client. Gửi lại không tạo/thu trùng, không sửa người lập/tiền đã chốt; đơn hủy hoặc thông tin không khớp không được thanh toán. Frontend Staff dùng cùng module Admin, không có API/schema mới. Chi tiết: [STAFF_INVOICES_TESTS.md](../postman/STAFF_INVOICES_TESTS.md).

## API danh mục sân công khai cho Customer — 04/12/2026

GET get_public_courts.php đọc đúng id/court_code/court_name/court_type/price/image/description/status từ courts, mọi trạng thái; [] khi trống. GET get_public_court_availability.php?id=123&date=YYYY-MM-DD trả court_id/date/court_status, busy chỉ gồm start_time/end_time và rules 06:00–23:00. Chỉ pending/confirmed/in_use/completed giữ chỗ, cancelled không chặn. Không trả booking ID/mã đơn/tên/điện thoại/email/khách hàng/tài chính.

API công khai, chỉ đọc, không require quyền Admin và không sửa get_courts/get_court_detail hay CRUD sân quản trị. Availability dùng transaction snapshot, validate ID/ngày; không tạo dữ liệu/schema. Không mở API tạo đặt sân Customer trong đợt này. Contract: [CUSTOMER_COURTS_TESTS.md](../postman/CUSTOMER_COURTS_TESTS.md).

## API đặt sân Customer thật — 04/12/2026

GET get_customer_booking_form.php, get_customer_bookings.php, get_customer_booking.php?id=123; POST quote_customer_booking.php, create_customer_booking.php, cancel_customer_booking.php. Dùng customer_booking_helpers.php/PDO chung, courtRequireRoles(['customer']), role/status MySQL mỗi request, CSRF cho POST, ownership WHERE customer_id=user_id phiên. Không tin customer_id/role/status/giá từ client, không mở API quản trị cho Customer.

Giờ nguyên tiếng 06:00–23:00, start trong tương lai, sân active, tiền DECIMAL bằng số nguyên xu. Create khóa court -> account -> xung đột booking -> invoice theo cơ chế cùng sân với Admin/Staff; expected_total từ báo giá phải khớp giá mới nhất, agree_policy=true. Tự confirmed/unpaid và lập invoice cùng transaction; issuer/creator là Customer thật. Retry cùng Customer/slot/method/note, creator của chính khách trả đơn cũ; xung đột khác 409. Invoice lỗi rollback cả booking.

Cancel chỉ own pending/confirmed, unpaid ở cả booking/invoice, chưa có phí dịch vụ/giảm giá, trước start ít nhất 2 giờ; snapshot phải khớp. Dùng khóa court -> booking -> account -> invoice, đổi status cancelled, giữ lịch sử/tiền/hóa đơn, retry cancelled không ghi lại. Không có schema mới hoặc dịch vụ/khuyến mãi theo lựa chọn đã chốt. Cấu trúc 4 bảng hiện có giữ nguyên. Chi tiết: [CUSTOMER_BOOKING_TESTS.md](../postman/CUSTOMER_BOOKING_TESTS.md).

## API Tổng quan Admin — 04/12/2026

GET get_admin_dashboard.php, Session Admin active qua courtAdmin; Staff/Customer bị 403, chưa phiên 401, sai method 405. dashboard_helpers.php tổng hợp snapshot read-only từ users/courts/bookings/invoices, dùng paymentSelect hiện có để đối chiếu trạng thái/tiền. Không tạo dữ liệu trong GET hoặc thay schema/quyền API khác.

Response date/generated_at/summary/revenue_points(30 ngày)/today_bookings(tối đa 6)/courts/revenue_basis. Tổng tiền chính xác bằng số nguyên xu, trả chuỗi DECIMAL; tổng 7/30 ngày tính tại backend. Chỉ invoice paid + booking paid hợp lệ, loại pending/cancelled/mismatch/thiếu invoice; phân ngày theo invoice.updated_at, không theo booking.updated_at khi nhận/trả sân. Nhóm sân rời nhau: in_use ưu tiên, active không có in_use là trống, còn lại maintenance/inactive. CustomerCount chỉ role customer. Contract: [ADMIN_DASHBOARD_TESTS.md](../postman/ADMIN_DASHBOARD_TESTS.md).

## API Tổng quan Staff — 04/12/2026

GET get_staff_dashboard.php; Session active thuộc admin/staff qua courtRequireRoles, kiểm tra lại role/status ở MySQL. Guest 401, Customer hoặc tài khoản khóa/ngừng 403, sai method 405 Allow: GET. API chỉ SELECT users/courts/bookings trong snapshot REPEATABLE READ, không yêu cầu invoices và không trả dữ liệu tài chính. get_admin_dashboard.php vẫn chỉ Admin.

Response date/generated_at, summary (today_bookings/today_total/today_pending/today_cancelled/today_completed/booked_seconds_today/total_courts/active_courts/in_use_courts/available_courts/unavailable_courts/week_bookings/period_bookings), booking_points gồm 30 {date,count}, today_bookings tối đa 6 và courts đầy đủ. Ngày sử dụng theo Asia/Ho_Chi_Minh; cancelled không cộng biểu đồ. today_total và bảng vẫn giữ đơn hủy để tra cứu. Summary/courts/today_bookings dùng dashboardOperations chung với Admin; doanh thu Admin giữ xử lý riêng. Không migration/seed/ghi dữ liệu trong GET. Contract: [STAFF_DASHBOARD_TESTS.md](../postman/STAFF_DASHBOARD_TESTS.md).
