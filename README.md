# Smash Club – Website quản lý sân cầu lông

Website chạy trực tiếp trên Apache/XAMPP. Giao diện được xây dựng theo `AGENTS.md`; đăng ký và đăng nhập đã được kết nối PHP/MySQL. Toàn bộ giao diện sử dụng tiếng Việt, tiền VNĐ, thời gian 24 giờ và ngày hiển thị dd/MM/yyyy. Hình minh họa SVG được lưu cục bộ; không phụ thuộc CDN.

## Chạy dự án

1. Mở `C:\xampp\htdocs\badminton-management` bằng Visual Studio Code.
2. Bật Apache trong XAMPP. Apache của dự án dùng cổng **9000**.
3. Truy cập **http://localhost:9000/badminton-management/**.
4. Bật MySQL cổng **3307**, mở **Đăng nhập**, nhập email/mật khẩu của tài khoản đã đăng ký. Không còn đăng nhập bằng tài khoản mẫu hoặc tên vai trò.

Không cần npm, Node.js hoặc framework. Không mở HTML bằng `file://`: JavaScript ES Modules cần được phục vụ qua HTTP. Để đăng ký tài khoản, bật thêm MySQL cổng **3307**; PHP/PDO dùng cấu hình có sẵn tại `backend/config/database.php` và bảng `badminton_management.users` do bạn đã tạo. Mở **http://localhost:9000/badminton-management/register.html**. Hướng dẫn Postman, SQL kiểm chứng và kết quả kiểm thử: [postman/REGISTER_TESTS.md](postman/REGISTER_TESTS.md).

## Đăng nhập và phiên

Mở **http://localhost:9000/badminton-management/login.html** và dùng tài khoản trong bảng MySQL `users`. API hỗ trợ `admin`, `staff` và `customer`; đăng ký tiếp tục tạo `customer/active`. Không tự tạo admin hoặc thay đổi tài khoản có sẵn.

Đăng nhập dùng PHP Session với cookie HttpOnly, SameSite=Lax và Secure khi HTTPS. Mật khẩu không được lưu trong LocalStorage/SessionStorage. Vai trò được lấy từ MySQL; URL `next` và role gửi từ trình duyệt không quyết định trang đích. Admin đến `frontend/admin/dashboard.html`, staff đến `frontend/staff/dashboard.html`, customer đến `frontend/customer/courts.html`.

Checkbox ghi nhớ đăng nhập dài hạn được vô hiệu hóa; khu vực tài khoản mẫu đã bỏ. Các nút đăng xuất ở admin/staff/customer dùng một API PHP Session: xác nhận, hủy Session/cookie, xóa xác thực cũ trong Storage rồi chuyển về login. Chọn Quay lại giữ nguyên phiên. Trang trở lại bằng Back được kiểm tra phiên trước khi hiển thị lại. Khôi phục/đổi mật khẩu, đặt sân và thanh toán còn mô phỏng; quản lý sân Admin dùng API thêm/danh sách/xem/sửa/xóa MySQL.

Xem [postman/LOGIN_TESTS.md](postman/LOGIN_TESTS.md) để dùng Postman, kiểm tra PHP Session và đọc kết quả kiểm thử. Nếu trình duyệt còn giữ mã cũ, dùng Ctrl+F5 hoặc [URL có phiên bản](http://localhost:9000/badminton-management/login.html?verify=login-20261201).

## Công nghệ và cấu trúc

- HTML5, CSS3 với CSS Variables, JavaScript thuần và ES Modules.
- SVG cho icon, biểu đồ và hình minh họa sân/dịch vụ.
- LocalStorage chỉ lưu dữ liệu nghiệp vụ mẫu; trạng thái đăng nhập được quản lý ở máy chủ bằng PHP Session.
- Đăng ký/đăng nhập/đăng xuất, thêm, tải danh sách, xem, sửa và xóa sân Admin gọi PHP thật qua Fetch; các nghiệp vụ còn lại vẫn là mẫu.

```text
badminton-management/
├── AGENTS.md                         # Yêu cầu frontend và quy định backend hiện hành
├── index.html                        # Trang chủ khách hàng
├── login.html
├── register.html
├── forgot-password.html
├── frontend/
│   ├── admin/                        # 14 trang quản trị
│   ├── staff/                        # 8 trang vận hành
│   ├── customer/                     # 9 trang khách hàng
│   └── assets/
│       ├── css/                      # 9 file CSS, gồm responsive và CSS Print
│       ├── js/
│       │   ├── config.js             # Cấu hình chung
│       │   ├── api.js                # Adapter Mock/Fetch
│       │   ├── mock-data.js          # Dữ liệu liên kết theo ngày khởi tạo
│       │   ├── mock-service.js       # Truy xuất dữ liệu và nghiệp vụ
│       │   ├── common.js             # Template modal, toast, định dạng, nối sự kiện shell
│       │   ├── app.js                # Guard, Fetch dữ liệu, khởi tạo module; không tạo HTML trang
│       │   ├── auth.js
│       │   ├── profile.js
│       │   ├── admin/                # courts.js (MySQL), management.js, dashboard/calendar/reports/settings/booking-actions
│       │   ├── staff/                # Nhận/trả sân
│       │   └── customer/             # Trang dịch vụ và đặt sân 7 bước
│       ├── images/                   # 10 SVG minh họa cục bộ
│       ├── icons/                    # Favicon SVG
│       └── fonts/                    # Dùng font hệ thống hỗ trợ tiếng Việt
├── backend/
│   ├── api/
│   │   ├── register.php              # API đăng ký khách hàng
│   │   ├── login.php                 # Đăng nhập và đọc PHP Session
│   │   ├── logout.php                # Hủy PHP Session, cookie và kiểm tra CSRF
│   │   ├── create_court.php           # Thêm sân và upload ảnh, chỉ Admin
│   │   ├── get_courts.php             # Đọc sân MySQL, chỉ Admin
│   │   └── test_connection.php       # Công cụ kiểm tra kết nối có sẵn
│   ├── config/
│   │   └── database.php              # Kết nối PDO dùng chung, giữ nguyên
│   └── README.md                     # Cấu trúc và hướng dẫn backend
├── database/                         # Giữ nguyên; không có migration hoặc SQL tạo bảng mới
└── postman/                          # Collection đăng ký và hướng dẫn kiểm thử
```

## Chức năng đã triển khai

**Dùng chung:** đăng nhập admin/staff/customer bằng MySQL, đăng xuất chung cho admin/staff/customer, ẩn/hiện mật khẩu, đăng ký khách hàng, kiểm tra biểu mẫu, quên mật khẩu mô phỏng, đổi mật khẩu mẫu, chỉnh sửa hồ sơ và ảnh. Menu, modal xác nhận, toast, loading/error/empty state, tìm kiếm, lọc, sắp xếp và phân trang.

**Admin:** dashboard từ kho dữ liệu mô phỏng; quản lý sân, quy tắc giá theo sân/ngày/giờ, khách hàng, nhân viên, dịch vụ/tồn kho, khuyến mãi. Quản lý đặt sân, xem lịch Timeline 06:00–23:00, chuyển ngày, tạo đơn từ ô trống, xem/sửa/hủy/xác nhận đơn. Hóa đơn, in hóa đơn bằng CSS Print, thanh toán tiền mặt/chuyển khoản mô phỏng. Báo cáo theo khoảng ngày, nhóm ngày/tháng/năm, doanh thu sân/dịch vụ, công suất, tỷ lệ hủy, khách hàng/dịch vụ/khung giờ nổi bật, xuất CSV UTF-8. Cài đặt tên, logo, liên hệ, giờ mở cửa, chính sách và thông tin thanh toán.

**Staff:** dashboard vận hành, lịch, đặt sân, khách hàng, xác nhận/nhận sân, thêm dịch vụ trong khi chơi, trả sân và tự lập hóa đơn, xác nhận thanh toán, thông tin cá nhân. Menu không hiển thị quản lý nhân viên, cài đặt hệ thống hay báo cáo tài chính tổng thể.

**Customer:** trang chủ, sân dạng card, tìm/lọc/sắp xếp, chi tiết với thư viện ảnh và giờ trống, bảng giá, dịch vụ, đặt sân theo 7 bước, tạm tính tự động, khuyến mãi, chọn cách thanh toán, xác nhận, lịch sử, chi tiết và hủy theo điều kiện, hồ sơ, liên hệ và vị trí minh họa.

## Quy tắc nghiệp vụ mẫu

- Các lượt đặt dùng giờ nguyên tiếng, ít nhất 1 giờ, trong 06:00–23:00 và giờ hoạt động hiện tại của cơ sở. Không đặt ngày trong quá khứ.
- Kiểm tra trùng lịch theo sân, ngày và khoảng `[bắt đầu, kết thúc)`. Hai đơn liền kề được phép. Đơn đã hủy không giữ chỗ.
- Giá được tính từng giờ. Quy tắc riêng của sân ưu tiên hơn quy tắc chung. Quy tắc chung cộng chênh lệch giá cơ bản của sân so với sân chuẩn 80.000 ₫.
- Mã **CHAO10** giảm 10% tiền sân trong thời gian áp dụng mẫu. Cả giảm phần trăm và số tiền cố định được giới hạn trong tiền sân; dịch vụ không bị giảm âm.
- Giữ số lượng dịch vụ khi đặt; điều chỉnh tồn kho khi sửa hoặc thêm dịch vụ; hoàn tồn khi hủy. Giá dịch vụ đã thêm được giữ trong hóa đơn.
- Trạng thái: Chờ xác nhận → Đã xác nhận → Đang sử dụng → Đã hoàn thành. Chỉ đơn chờ/đã xác nhận và chưa lập hóa đơn được hủy/sửa. Không nhận sân nếu lượt trước của sân đó chưa trả.
- Khách hàng chỉ xem đơn của mình và chỉ hủy trước giờ chơi ít nhất 2 giờ. Không sửa trực tiếp lịch; hủy rồi đặt lại khi đủ điều kiện.
- Trả sân tự lập hóa đơn. Một đơn chỉ có một hóa đơn. Sau khi lập hóa đơn không đổi lịch, dịch vụ hoặc hủy đơn. Thanh toán một lần, đồng bộ trạng thái hóa đơn và đặt sân. Chưa triển khai hoàn tiền.
- Không xóa sân/dịch vụ đã được tham chiếu trong lịch sử. Có thể ngừng hoạt động. Khóa hồ sơ khách hàng/nhân viên cũng ngăn tài khoản liên kết đăng nhập.
- Doanh thu tính theo ngày thanh toán; lượt đặt/công suất theo ngày sử dụng. Công suất sử dụng số sân hoạt động và giờ mở cửa hiện tại, không phải lịch sử thay đổi cấu hình.

## Dữ liệu và khôi phục

**Đăng ký, đăng nhập, kiểm tra phiên, đăng xuất và thêm/đọc sân tại trang Admin** sử dụng PHP thật (dữ liệu users/courts trong MySQL). Danh sách sân Customer, dashboard, lịch đặt, hóa đơn và các nghiệp vụ còn lại vẫn sử dụng **Mock Data**, chưa đồng bộ với courts trong SQL. Không có gửi email, tin nhắn, chuyển tiền hay liên hệ thật.

Khóa dữ liệu nghiệp vụ mẫu là `smash-club-data-v1`. Khóa phiên cũ `smash-club-session-v1` không còn được dùng để xác thực hoặc phân quyền. PHP Session được dùng chung giữa các tab cùng origin; bộ nhớ trình duyệt không quyết định danh tính. Dữ liệu mẫu vẫn tách biệt khi đổi hostname hoặc cổng.

Khôi phục bằng tài khoản Admin → **Cài đặt hệ thống → Khôi phục dữ liệu mẫu** và xác nhận. Hoặc xóa hai khóa trên trong Developer Tools → Application → Storage rồi tải lại. Việc khôi phục chỉ thay thế tài khoản, ảnh và giao dịch mẫu trong trình duyệt; không tác động đến tài khoản đã đăng ký trong MySQL. Dữ liệu mới có ngày tương đối so với ngày khởi tạo; sau nhiều ngày có thể khôi phục để lịch mẫu luôn sát hôm nay.

Trình duyệt chặn LocalStorage sẽ chỉ giữ dữ liệu trong bộ nhớ trang và thông báo giới hạn; khi đó không thể bảo đảm duy trì sau tải lại. Dung lượng ảnh tối đa 600 KB/ảnh. Nếu trình duyệt hết dung lượng, dữ liệu mới cũng có thể không được duy trì.

## Cấu trúc backend và tích hợp PHP sau này

Tất cả API PHP nằm trong `backend/api/`, mỗi API một file; cấu hình nằm trong `backend/config/` và dùng chung `backend/config/database.php`. Không tạo thư mục API ở gốc hoặc bản API trùng lặp. Endpoint đăng ký: **http://localhost:9000/badminton-management/backend/api/register.php**.

Các trang gọi `request(action, payload)` trong `api.js`; không truy cập LocalStorage để xử lý nghiệp vụ. Riêng `register`, `login`, `session`, `logout`, `court.create` và `courts.list` luôn gọi PHP thật, kể cả khi `USE_MOCK_DATA=true`. Đọc phiên dùng POST `backend/api/login.php` với `{ "action": "session" }`, trả người dùng hiện tại hoặc `null`; không tạo thêm API phiên. Không đổi cấu hình chung để tránh ảnh hưởng những chức năng chưa có backend. Chuyển `CONFIG.USE_MOCK_DATA` sang `false` sau khi Backend đã sẵn sàng, và cập nhật `API_BASE_URL`.

Adapter hiện chuẩn bị các file độc lập: `system/bootstrap.php`, `bookings/quote.php`, `bookings/save.php`, `bookings/change_status.php`, `bookings/update_services.php`, `invoices/create.php`, `payments/create.php`, cùng các file `create.php`, `update.php`, `delete.php` theo từng nhóm dữ liệu.

Request hiện là POST JSON; response thống nhất:

```json
{ "success": true, "data": {}, "message": "Thành công" }
```

Lỗi dùng mã HTTP phù hợp và `{ "success": false, "message": "Mô tả lỗi" }`. Endpoint bootstrap trả dữ liệu giống kết quả `MockService.execute('read')`, được lọc theo vai trò. Chế độ `action=session` của login.php trả tài khoản hiện tại hoặc `null`. Nếu muốn dùng GET cho đọc và `get_all.php`/`get_by_id.php`, chỉ đổi adapter, không phải viết lại giao diện.

Các API nghiệp vụ tương lai phải kiểm tra PHP Session và phân quyền tại máy chủ, kiểm tra dữ liệu, CSRF, giao dịch để chống trùng lịch/thanh toán và tính lại giá. Điều hướng/guard trên HTML hiện tại hỗ trợ giao diện; không thay thế kiểm tra quyền tại API nghiệp vụ. Không còn dùng mật khẩu mẫu trong trình duyệt để đăng nhập.

## Kiểm tra và giới hạn

Các kiểm tra nghiệp vụ bao gồm quyền ba vai trò, giá theo giờ, khuyến mãi, tồn kho/hoàn tồn, trùng lịch, lịch liền kề, CRUD, đăng ký/đổi mật khẩu, lập hóa đơn một lần và chống thanh toán lặp. JavaScript đã được kiểm tra cú pháp. Kết quả kiểm tra trình duyệt và responsive được ghi trong `VERIFICATION.md`.

Ngoài auth và API thêm/đọc sân Admin đã hoàn thành, chưa triển khai: backend sửa/xóa sân và các nghiệp vụ khác, ghi nhớ đăng nhập dài hạn, gửi email thật, khôi phục mật khẩu thật, cổng thanh toán, hoàn tiền, bản đồ trực tuyến, đặt định kỳ, khung giờ nửa tiếng hoặc đồng bộ nhiều thiết bị. Biểu đồ và hóa đơn lấy dữ liệu mô phỏng. Font dùng Segoe UI/Arial sẵn có trên máy. Cần kiểm tra thực tế trên các trình duyệt/thiết bị và máy in đích trước khi dùng trong môi trường thật.

## Đăng xuất

POST **http://localhost:9000/badminton-management/backend/api/logout.php**, header **X-Requested-With: XMLHttpRequest**, không cần body. Frontend tự gửi cookie cùng origin. API kiểm tra nguồn khi có Origin/Referer/Sec-Fetch-Site; không cần PDO/MySQL. GET trả 405, nguồn không hợp lệ trả 403, lỗi hệ thống trả 500.

Xem [postman/LOGOUT_TESTS.md](postman/LOGOUT_TESTS.md). Collection đăng nhập hiện có đã được bổ sung thành 23 request để kiểm tra cả logout và phiên sau khi hủy. CSDL hiện có ENUM admin/customer/staff. Đăng nhập đã hỗ trợ cả ba vai trò và staff được chuyển tới dashboard nhân viên. Logout tiếp tục dùng chung API, không phụ thuộc role. Không thay đổi MySQL.

## Bổ sung đăng nhập staff — 01/12/2026

- Đã rà soát các tệp mã nguồn và cấu trúc hiện tại. Tài khoản staff được người dùng chỉ định đã tồn tại (ID 65), role=staff, status=active; mật khẩu cung cấp khớp hash. Không tạo hoặc cập nhật tài khoản, không hardcode email/mật khẩu trong PHP/JavaScript.
- Sửa ba điểm: thêm staff vào bản đồ đích của backend/api/login.php (đăng nhập và đọc Session), cho phép role staff trong frontend/assets/js/api.js, thêm trang đích staff ở frontend/assets/js/auth.js.
- Trang đích: http://localhost:9000/badminton-management/frontend/staff/dashboard.html. Vai trò vẫn lấy từ MySQL; role/URL gửi từ client không nâng quyền.
- Các thay đổi còn lại ở mã nguồn chỉ là phiên bản import/module để trình duyệt tải bản hỗ trợ ba vai trò; CSS và thiết kế giữ nguyên.
- **12/12 kiểm tra HTTP thực tế đạt:** đăng nhập staff, giữ phiên, bỏ qua role/URL giả, trang staff HTTP 200, logout staff, customer hồi quy và đăng ký trùng.
- **15/15 nhóm JavaScript đạt**, gồm điều hướng đúng admin/staff/customer, xử lý lỗi, không tin LocalStorage, logout và hồi quy đăng ký.
- **16/16 tình huống backend biệt lập đạt:** ba vai trò hợp lệ, role lạ bị chặn, inactive/blocked, Session và lỗi hệ thống. Không tạo admin hoặc sửa trạng thái tài khoản thật.
- **Trình duyệt thực tế đạt:** đăng nhập tài khoản staff được chỉ định, hiển thị dashboard và menu nhân viên; tải lại vẫn giữ phiên; truy cập dashboard admin được đưa về dashboard staff; đăng xuất về login; Back sau logout không vào được trang staff. Không quan sát lỗi/cảnh báo console.
- Cấu trúc MySQL và dấu vân tay của toàn bộ **23** tài khoản trước/sau khớp hoàn toàn. API đăng ký, logout, file PDO và CSS giữ nguyên.
- Postman vẫn 23 request, đã bổ sung staff vào kiểm tra đường dẫn chuyển hướng. Khi thử staff, đặt expected_role=staff. Không đưa mật khẩu vào mã nguồn hoặc tài liệu.

## Thêm sân Admin — 02/12/2026

Admin → Sân cầu lông → Thêm sân dùng POST multipart/form-data tại `backend/api/create_court.php`, header `X-Requested-With: XMLHttpRequest`. Kiểm tra PHP Session và role/status hiện tại từ users; lưu đúng bảng courts đã có. Hỗ trợ ảnh JPG/JPEG/PNG/WEBP tối đa 5 MiB, kiểm tra nội dung, chống thực thi trong uploads và dọn ảnh khi ghi DB thất bại. Không thay schema, credential hoặc cấu hình XAMPP.

Form giữ thiết kế hiện tại; sân mới lưu vào MySQL và bảng được tải lại qua GET backend/api/get_courts.php. Mỗi lần mở/tải lại trang quản lý sân Admin đều lấy bảng courts, không trộn sân mẫu hoặc lưu danh sách vào LocalStorage. Lỗi API được báo thay vì fallback sang mock. Hàng thật không có nút sửa/xóa mẫu; Backend sửa/xóa sân chưa được triển khai.

Hướng dẫn, collection và kết quả kiểm tra thực tế: [postman/CREATE_COURT_TESTS.md](postman/CREATE_COURT_TESTS.md). Collection đăng nhập/đăng xuất giữ 23 request cũ và thêm 30 request thêm/đọc sân mặc định bị bỏ qua cho tới khi bật biến kiểm thử. Chưa xác nhận thao tác Admin tạo sân trên Apache/MySQL hoặc giao diện Chrome; các kiểm thử thành công của nghiệp vụ tạo dùng môi trường biệt lập như tài liệu mô tả.

### Bổ sung lưu và tải lại danh sách sân — 02/12/2026

GET `backend/api/get_courts.php` chỉ cho Admin active, đọc lại quyền từ users. Trả `{success,message,data:[...]}`, gồm các sân đã lưu, mới nhất trước. Adapter dùng GET cùng cookie và no-store. Sau khi thêm, bảng cập nhật response đã lưu rồi đọc lại danh sách; tải lại trang vẫn đọc MySQL. Đã đối chiếu hai sân người dùng tạo trong MySQL và xác minh nhiều lần đọc bằng endpoint trong Session thử biệt lập. Không thay đổi dữ liệu/schema thật. Các module ngoài quản lý sân Admin vẫn giữ nguồn dữ liệu hiện có.

## Tái cấu trúc toàn bộ frontend — 02/12/2026

Đã chuyển **35 trang** (4 trang gốc, 14 Admin, 8 Staff, 9 Customer) sang HTML trực tiếp. Header/sidebar/footer, tiêu đề, toolbar, bảng/thead, form và `<template>` của modal/hộp thoại được viết ngay trong HTML. JS chỉ nối sự kiện, tải dữ liệu và điền vùng động. Modal clone template có sẵn; tbody/card/option/biểu đồ vẫn được tạo theo dữ liệu. Không còn render toàn bộ #app hoặc #page-content.

Không đổi vị trí trang, thiết kế hay endpoint. Giữ nguyên 9 file CSS, chỉ bổ sung trạng thái hidden, 7 class thay inline style, vị trí timeline/bar chart bằng biến CSS và ảnh chi tiết trong `frontend/assets/css/components.css`. Cả PHP, database.php, uploads, api.js, config.js, mock-data.js và mock-service.js được giữ nguyên. Không cần SQL hay dependency mới.

HTML đã sửa:

- `forgot-password.html`
- `frontend/admin/booking-calendar.html`
- `frontend/admin/bookings.html`
- `frontend/admin/courts.html`
- `frontend/admin/customers.html`
- `frontend/admin/dashboard.html`
- `frontend/admin/employees.html`
- `frontend/admin/invoices.html`
- `frontend/admin/payments.html`
- `frontend/admin/profile.html`
- `frontend/admin/promotions.html`
- `frontend/admin/reports.html`
- `frontend/admin/services.html`
- `frontend/admin/settings.html`
- `frontend/admin/time-slots.html`
- `frontend/customer/booking-confirmation.html`
- `frontend/customer/booking-detail.html`
- `frontend/customer/booking.html`
- `frontend/customer/contact.html`
- `frontend/customer/court-detail.html`
- `frontend/customer/courts.html`
- `frontend/customer/my-bookings.html`
- `frontend/customer/profile.html`
- `frontend/customer/services.html`
- `frontend/staff/booking-calendar.html`
- `frontend/staff/bookings.html`
- `frontend/staff/check-in.html`
- `frontend/staff/check-out.html`
- `frontend/staff/customers.html`
- `frontend/staff/dashboard.html`
- `frontend/staff/invoices.html`
- `frontend/staff/profile.html`
- `index.html`
- `login.html`
- `register.html`

JavaScript đã sửa/tạo (14 file, trong đó 1 file mới):

- `frontend/assets/js/admin/booking-actions.js`
- `frontend/assets/js/admin/calendar.js`
- `frontend/assets/js/admin/courts.js` (mới)
- `frontend/assets/js/admin/dashboard.js`
- `frontend/assets/js/admin/management.js`
- `frontend/assets/js/admin/reports.js`
- `frontend/assets/js/admin/settings.js`
- `frontend/assets/js/app.js`
- `frontend/assets/js/auth.js`
- `frontend/assets/js/common.js`
- `frontend/assets/js/customer/booking.js`
- `frontend/assets/js/customer/pages.js`
- `frontend/assets/js/profile.js`
- `frontend/assets/js/staff/workflows.js`

Đã loại bỏ: renderAdminShell/renderCustomerShell/heading/brand tạo chuỗi giao diện, statCard tạo thẻ thống kê, renderField tạo form và các phép gán HTML toàn trang trong app/auth/profile/settings/dashboard/reports/calendar/management/workflows/customer. Chức năng mở modal, empty/error state được chuyển sang clone/bind HTML tĩnh. Không xóa file đang dùng; chỉ bỏ mã và import không còn caller.

Kết quả kiểm thử đợt này xem `VERIFICATION.md`, mục “Tái cấu trúc frontend 35 trang”. Các ghi nhận kiểm thử cũ bên trên là lịch sử của từng đợt, không thay thế kết quả hiện tại. Mở website qua Apache; dùng Ctrl+F5 nếu trình duyệt giữ cache cũ.

Giới hạn giữ nguyên: tài khoản SQL hiện chưa liên kết `personId` của kho mẫu, vì vậy lịch sử/chi tiết đơn và lưu hồ sơ/đổi mật khẩu mẫu của Customer chưa có luồng hoàn chỉnh cho tài khoản SQL. Quên mật khẩu/liên hệ/thanh toán vẫn là mô phỏng. Tái cấu trúc này không thêm API hoặc thay kiến trúc xác thực để giải quyết các nghiệp vụ đó.

## Xem, sửa và xóa sân Admin — 03/12/2026

Trang frontend/admin/courts.html gọi ba endpoint riêng get_court_detail.php (GET), update_court.php (POST multipart/form-data) và delete_court.php (DELETE), đều trong backend/api/. Chỉ Admin active được kiểm tra lại từ MySQL qua PHP Session. Giữ nguyên thêm sân/auth/schema; không cần chạy SQL.

Modal HTML, CSS và JavaScript tách riêng; dữ liệu sau sửa/xóa tải lại qua get_courts.php, giữ tìm/lọc và cập nhật thống kê/phân trang. Xóa có xác nhận và chặn dữ liệu liên quan; ảnh giữ/thay/dọn sau commit theo thư mục upload hiện có. Hướng dẫn API/Postman và kết quả thực tế, bao gồm giới hạn chưa kiểm thử ghi MySQL: [COURT_MANAGEMENT_TESTS.md](postman/COURT_MANAGEMENT_TESTS.md).

## Tạo lịch đặt sân Admin — 03/12/2026

Trang `frontend/admin/bookings.html` đã lấy sân/khách hàng/danh sách từ MySQL và gửi tạo lịch qua `backend/api/create_booking.php`. Giá tính từ sân thật; chặn trùng lịch bằng transaction/khóa sân; sau lưu và tải lại trang vẫn thấy đơn. Chỉ Admin active, có CSRF; không đổi schema. Dịch vụ/khuyến mãi chưa áp dụng cho đơn thật. Các trang lịch/Staff/Customer giữ chế độ mô phỏng hiện có. Xem [postman/CREATE_BOOKING_TESTS.md](postman/CREATE_BOOKING_TESTS.md) để biết API, Collection và kết quả kiểm thử.

## Sửa và xóa lịch đặt sân Admin — 03/12/2026

Cột Thao tác của bảng đặt sân Admin có icon Xem/Sửa/Xóa màu xanh lá. Sửa tự điền dữ liệu mới nhất và ghi MySQL; Xóa có xác nhận, chỉ bỏ dòng sau backend thành công. Chặn lịch sử/đã thanh toán/quá giờ và dữ liệu liên quan; không đổi schema. Chi tiết API, giới hạn và kiểm thử thực tế: [postman/EDIT_BOOKING_TESTS.md](postman/EDIT_BOOKING_TESTS.md).


## Gỡ khách hàng mẫu Admin — 03/12/2026

Đã bỏ bộ sinh 12 hồ sơ KH001–KH012 khỏi mock-data.js. Khi đọc kho `smash-club-data-v1`, mock-service.js chỉ gỡ khách hàng khớp đồng thời mã, điện thoại và email của bộ seed cũ; giữ hồ sơ nhập thủ công, các trường dữ liệu nghiệp vụ khác và các khóa xác thực. Áp dụng cho LocalStorage và bản sao SessionStorage nếu có. Khởi tạo mới hoặc khôi phục kho mẫu không sinh lại khách hàng.

Trang Admin customers giữ HTML/CSS, bảng, tìm/lọc, modal và các thao tác hiện có. Khi danh sách rỗng, hiển thị “Chưa có khách hàng nào trong hệ thống.”; không chèn hàng mẫu. Lỗi request tiếp tục đi qua trạng thái lỗi hiện có.

Tại thời điểm gỡ mẫu, trang chưa có API danh sách/ghi khách hàng; phần bổ sung API bên dưới thay thế nguồn dữ liệu Admin. Không thêm hoặc tận dụng API form đặt sân làm API quản lý khách hàng: get_booking_form_data.php chỉ trả khách hàng active để tạo lịch và thiếu các trường quản lý. Tại thời điểm gỡ mẫu, tài khoản đăng ký qua register.php nằm trong MySQL và chưa được đồng bộ vào trang này. Nhiệm vụ chỉ gỡ dữ liệu mẫu, không sửa backend, tài khoản, schema hoặc các giao dịch.


## Thêm khách hàng Admin — 03/12/2026

POST `backend/api/create_customer.php` nhận JSON full_name, phone, email, password, confirm_password và status (mặc định active). Yêu cầu PHP Session Admin active, header X-Requested-With: XMLHttpRequest và nguồn cùng origin. Kiểm tra lại quyền trong users; role luôn customer, terms_accepted=0, ngày tạo do MySQL cấp. Không chấp nhận role/id/ngày tạo từ client; mật khẩu hash theo chính sách đăng ký, không trả password/hash. Kiểm tra trùng email/phone trên toàn bộ users và UNIQUE chống request cạnh tranh; transaction ghi/đọc lại/commit, rollback khi lỗi. Không đổi schema hoặc dữ liệu có sẵn.

GET `backend/api/get_customers.php` chỉ trả users.role=customer, mọi trạng thái, không có mật khẩu/hash. Trang Admin customers và form Thêm dùng nguồn MySQL này; lưu thành công hiện hàng mới, xóa bộ lọc đang che kết quả, sau đó tải lại danh sách. Tải lại trang không mất khách vừa tạo. Không trộn khách LocalStorage/mock và không fallback khi API lỗi. Lượt đặt đếm bookings; tổng chi tiêu cộng total_amount của đơn paid và không cancelled. Ngày đăng ký lấy created_at máy chủ.

Giữ bố cục/CSS. Form thêm có mật khẩu và xác nhận; chống gửi trùng, giữ form khi lỗi và không báo lỗi tạo lại khi ghi thành công nhưng tải danh sách thất bại. Xem chi tiết dùng dữ liệu thật đã tải. Đã bổ sung API sửa thông tin liên hệ và ngừng hoạt động; xem phần bổ sung bên dưới.

Contract, ví dụ và kết quả kiểm thử: [CREATE_CUSTOMER_TESTS.md](postman/CREATE_CUSTOMER_TESTS.md).


## Sửa và ngừng hoạt động khách hàng Admin — 03/12/2026

GET get_customer_detail.php?id=<id> tải mới dữ liệu trước khi mở form hoặc xác nhận. POST update_customer.php nhận JSON id/full_name/phone/email/original để chỉ cập nhật thông tin liên hệ. original là bộ ba trường gốc từ GET, dùng phát hiện ghi đè thông tin đã thay đổi và trả 409. POST deactivate_customer.php nhận JSON id, chuyển active sang inactive; gửi lặp giữ inactive, tài khoản blocked trả 409. Không có API kích hoạt lại hoặc đổi mật khẩu trong phần bổ sung này.

Ba API dùng PHP Session Admin active và giới hạn target users.role=customer; POST yêu cầu header/nguồn cùng origin như API thêm. UPDATE khóa bản ghi, kiểm tra UNIQUE trên mọi tài khoản (loại chính ID đang sửa), transaction/rollback. Giữ nguyên password/role/terms_accepted/created_at, không xóa hoặc sửa lịch sử đặt sân/thanh toán. Login và đọc phiên có sẵn kiểm tra status=active nên tài khoản inactive không được đăng nhập/tiếp tục xác thực.

Các nút trong cột Thao tác giữ kiểu icon/class và gọi API thật; sửa tự điền thông tin mới nhất, ngừng có xác nhận và vô hiệu hóa khi không còn active. Chặn gửi trùng/đóng modal trong lúc ghi; chỉ áp dụng response sau server thành công rồi tải lại bảng. Lỗi tải lại sau khi lưu được báo riêng, không tự gửi lại POST. Giữ nguyên CSS và nguồn dữ liệu của các trang khác.

Contract, cách dùng và kiểm thử: [UPDATE_CUSTOMER_TESTS.md](postman/UPDATE_CUSTOMER_TESTS.md).


## Quản lý nhân viên Admin bằng MySQL — 03/12/2026

Trang employees bỏ hai hồ sơ mẫu NV001/NV002. mock-data không sinh lại nhân viên; mock-service chỉ dọn hồ sơ khớp đồng thời mã, phone và email seed trong đúng khóa smash-club-data-v1 của LocalStorage/SessionStorage. Giữ khóa xác thực, hồ sơ nhập thủ công và nghiệp vụ khác; không xóa tài khoản users thật.

API tại backend/api: create_employee.php (POST), get_employees.php (GET), get_employee_detail.php?id=<id> (GET), update_employee.php (POST), change_employee_status.php (POST). Dùng PHP Session Admin active, CSRF cùng origin như API hiện có, JSON và PDO chung. Chỉ target staff; tạo luôn role=staff và hash mật khẩu; UNIQUE email/phone trên mọi tài khoản. Sửa liên hệ có original chống ghi đè; trạng thái nhận đích active/inactive và expected_status, idempotent, không tự mở khóa blocked. Transaction và rollback bảo toàn dữ liệu.

Frontend thêm/xem/sửa/ngừng/kích hoạt lại dùng MySQL, không trộn kho mẫu hoặc fallback khi lỗi. Giữ CSS, bố cục và các cột; trạng thái rỗng: Chưa có nhân viên nào trong hệ thống. Chức vụ hiển thị Nhân viên từ role=staff; schema chưa có vị trí chi tiết/ngày nhận việc nên không giả các giá trị đó, ngày hiển thị là created_at. Không đổi schema, mật khẩu khi sửa, tài khoản Admin/Customer, đăng ký/đăng nhập/đăng xuất hay lịch sử giao dịch.

Contract và kiểm thử: [EMPLOYEE_MANAGEMENT_TESTS.md](postman/EMPLOYEE_MANAGEMENT_TESTS.md).


## Lịch đặt sân Admin đọc MySQL — 03/12/2026

GET backend/api/get_booking_calendar.php?date=YYYY-MM-DD dùng PHP Session Admin active. Bỏ date để xem hôm nay theo Asia/Ho_Chi_Minh. Endpoint chỉ SELECT trong cùng snapshot: toàn bộ courts (cả sân chưa có đơn, maintenance/inactive) và bookings của ngày chọn, loại cancelled, giữ các trạng thái còn lại và khách inactive trong lịch sử. Không tạo/xóa dữ liệu hoặc đổi schema.

Trang Admin booking-calendar dùng module riêng, không đọc danh sách sân/lịch từ mock hoặc Storage. Sân bên trái lấy cùng bảng courts mà quản lý sân đang ghi. Sự kiện theo court_id, booking_date, start_time/end_time; vị trí tính cả phút/giây, giữ khung 06:00–23:00 và màu trạng thái cũ. Ô đã đặt, sân không hoạt động và giờ đã qua không nhận thao tác tạo lịch. Không có sân/lịch có thông báo rỗng; lỗi API có lỗi và thử lại, không fallback mẫu.

Tự tải lại mỗi 15 giây khi tab hiển thị và khi quay về tab; tạm ngưng polling khi ẩn hoặc đang mở modal, dọn timer/listener khi rời trang. Kết quả ngày cũ không được ghi đè ngày mới. Tạo lịch dùng lại booking.form/booking.create thật, giữ ngày ô vừa chọn, cập nhật về ngày đơn vừa lưu; xem chi tiết dùng booking.detail thật. Các nghiệp vụ sửa/trạng thái/invoice mô phỏng không được gắn vào modal lịch thật.

Phạm vi đã xác nhận: chỉ lịch Admin đọc sân/đơn đã có trong MySQL; luồng đặt sân Customer và lịch Staff giữ nguyên. Các đơn Customer còn ở LocalStorage không được gộp vào lịch thật. Không xóa kho mẫu dùng chung của các trang khác hoặc tài khoản/đơn MySQL thật.

Contract và kiểm thử: [ADMIN_CALENDAR_TESTS.md](postman/ADMIN_CALENDAR_TESTS.md).


## Hóa đơn Admin từ đặt sân — 03/12/2026

Schema mới trong database/invoices.sql được chuẩn bị riêng để duyệt/chạy một lần; ứng dụng không tự tạo bảng. Các API tại backend/api: create_invoice.php (POST booking_id, idempotent), get_invoices.php, get_invoice_detail.php?id và get_invoice_form_data.php (GET). Chỉ Admin active, POST kiểm tra CSRF cùng origin, không nhận tổng tiền/status/người lập từ client. Snapshot giá/tên/sân/khung giờ lấy từ booking đã lưu; UNIQUE booking_id chống lập trùng, transaction sân -> đơn -> hóa đơn. Không tự đánh dấu đã thanh toán nếu booking chưa paid.

Khi tạo đơn MySQL qua create_booking.php, hóa đơn được lập cùng transaction trước commit; lỗi hóa đơn rollback cả đơn. Các đơn cũ chưa có hóa đơn có thể lập bằng nút hiện có; GET chỉ đọc, không tự backfill hoặc seed dữ liệu. Đơn đã có hóa đơn không được sửa/xóa theo quy tắc quan hệ hiện có và FK RESTRICT; giữ nguyên lịch sử, mật khẩu, tài khoản. Luồng Customer mô phỏng và Staff giữ nguyên phạm vi trước.

Admin invoices dùng module/API riêng, bỏ nguồn hóa đơn mẫu. Giữ bảng/tìm/lọc/phân trang/chi tiết/in; dữ liệu rỗng/lỗi rõ ràng, không fallback. Đọc lại 15 giây khi mở tab, khi quay lại tab hoặc có tín hiệu booking/hóa đơn mới từ tab cùng origin; Storage chỉ giữ tín hiệu, không chứa danh sách/hóa đơn hay xác thực. Xác nhận đã thu tiền cho hóa đơn Admin dùng API thật confirm_invoice_payment.php; không gắn thanh toán mô phỏng cho hóa đơn thật.

Contract và kiểm thử: [ADMIN_INVOICE_TESTS.md](postman/ADMIN_INVOICE_TESTS.md).

### Xác nhận đã thanh toán hóa đơn Admin

Trong chi tiết hóa đơn chưa thanh toán có nút “Xác nhận đã thanh toán”. Admin kiểm tra tổng tiền, chọn tiền mặt/chuyển khoản và xác nhận sau khi đã thu đủ. POST `backend/api/confirm_invoice_payment.php` nhận `invoice_id`, `payment_method` qua PHP Session Admin active, kiểm tra CSRF và đối chiếu dữ liệu server. Transaction cập nhật cả invoices.status=paid và bookings.payment_status=paid cùng phương thức; không sửa tiền hay trạng thái sử dụng sân. Gửi lại hóa đơn đã paid không ghi nhận lần nữa. Không đổi schema, không nối thanh toán mô phỏng, không thực hiện chuyển tiền ngân hàng.

Bảng và chi tiết hóa đơn cập nhật sau khi API thành công; hóa đơn paid ẩn nút xác nhận nhưng vẫn in được. Contract, các lỗi và kết quả kiểm thử nằm trong tài liệu Postman phía trên.

## Thanh toán Admin chỉ hiển thị dữ liệu MySQL — 03/12/2026

Trang payments dùng `get_payments.php` và `get_payment_detail.php?booking_id=...` (GET, Admin active), tổng hợp bookings LEFT JOIN invoices và thông tin users/courts. Mỗi dòng là một đơn thật, kể cả chưa có hóa đơn. Bỏ nguồn thanh toán mẫu; không tạo mã giao dịch, paid_at hay giao dịch ngân hàng giả. Không thêm bảng/cột hoặc API ghi. Cột Mã đặt sân và Cập nhật phản ánh đúng booking_code và thời điểm cập nhật dữ liệu hiện có.

Hiển thị Chưa thanh toán/Đã thanh toán/Đã hủy/Cần kiểm tra; không tự sửa dữ liệu lệch hoặc ghi nhận hoàn tiền. Chỉ xem chi tiết, tìm/lọc/phân trang. Tự tải lại 10 giây khi mở tab, khi quay lại hoặc nhận tín hiệu hóa đơn thay đổi; cập nhật cả chi tiết đang mở. Lỗi/rỗng rõ ràng, không fallback mẫu hoặc xóa Storage dùng chung. Xác nhận thu tiền vẫn ở trang Hóa đơn.

Contract và kiểm thử: [ADMIN_PAYMENTS_TESTS.md](postman/ADMIN_PAYMENTS_TESTS.md).

## Lịch đặt sân Staff dùng chung API Admin — 03/12/2026

`frontend/staff/booking-calendar.html` đã chuyển từ lịch mẫu sang `get_booking_calendar.php` hiện có. Endpoint chỉ mở thêm quyền đọc cho Staff active (cùng Admin), kiểm tra PHP Session và role/status MySQL ở mỗi lần gọi. Giữ nguyên quyền Admin của các API khác và không đổi schema.

Staff dùng chung module lịch thật, xem sân/đơn đúng ngày/giờ, lọc sân, chọn ngày và xem chi tiết mới nhất từ cùng API. Tự tải 15 giây khi tab hiện, khi quay lại; có loading/error/empty, không fallback mẫu. Ô nền trắng. Nút Tạo đặt sân và ô trống hợp lệ đã gọi form/tạo đơn MySQL, ghi nhận đúng Staff và tự sinh hóa đơn cùng transaction. Lịch tải lại đúng ngày sau lưu. Quản lý đặt sân Staff đã dùng chung xem/tạo/sửa/xóa với Admin theo mục bên dưới; xác nhận thanh toán và các API quản trị khác giữ nguyên.

Contract và kiểm thử: [STAFF_CALENDAR_TESTS.md](postman/STAFF_CALENDAR_TESTS.md).

Tạo đặt sân Staff dùng lại GET `get_booking_form_data.php` và POST `create_booking.php`, PHP Session Admin/Staff active. Giữ kiểm tra CSRF, tương lai, khách/sân hoạt động, trùng lịch và tính tiền ở server; không có mock fallback. Không cần chạy SQL. Kiểm thử bổ sung: 147 HTTP checks cô lập và 34 Staff JavaScript checks, cùng hồi quy lịch Admin.

## Quản lý đặt sân Staff dùng dữ liệu và thao tác Admin — 03/12/2026

`frontend/staff/bookings.html` dùng chung `admin/bookings.js` với Admin, lấy danh sách/chi tiết/form từ MySQL. Giữ bảng/cột, tìm/lọc/phân trang và thao tác Tạo/Xem/Sửa/Xóa; bổ sung đúng template xác nhận xóa từ Admin. Không gọi các hành động mock cho dòng thật và không fallback mẫu khi API lỗi.

Mở Staff active cho GET get_bookings.php/get_booking_detail.php, POST update_booking.php, DELETE delete_booking.php; tạo/form đã được nối trước. Giữ server-side role/status/CSRF, tính tiền, trùng giờ, transaction và khóa lịch sử/hóa đơn. Đơn đã có hóa đơn, đã thanh toán/sử dụng/quá giờ hoặc đã có phí dịch vụ/giảm giá tiếp tục không sửa/xóa được. Không gỡ ràng buộc hoặc đổi schema, auth, CSS hay các trang Staff khác.

Contract và kiểm thử: [STAFF_BOOKINGS_TESTS.md](postman/STAFF_BOOKINGS_TESTS.md).

## Liên kết Nhận sân -> Trả sân Staff — 04/12/2026

Hai trang check-in/check-out đã dùng dữ liệu bookings MySQL. GET get_staff_workflow.php?stage=check-in/check-out đọc các đơn confirmed/in_use; POST check_in_booking.php chuyển confirmed -> in_use, POST check_out_booking.php chuyển in_use -> completed. Phiên Staff/Admin active, CSRF và khóa sân/đơn ở backend; nhận lại/trả lại cùng đơn không xử lý trùng. Nhận trong ngày, chưa hết giờ, sân active và chưa có khách đang sử dụng. Có thể nhận sớm cùng ngày khi sân rảnh.

Sau nhận, đơn xuất hiện ở Trả sân & dịch vụ trên cùng nguồn dữ liệu. Trả sân giữ hóa đơn đã có, tạo hóa đơn từ phí đã lưu nếu chưa có, cùng transaction; lỗi hóa đơn rollback trạng thái. Không tự đánh dấu thanh toán. Hai trang đọc lại 10 giây khi hiện, khi quay lại hoặc có tín hiệu tab khác; không fallback dữ liệu mẫu. Tổng phí dịch vụ đã lưu vẫn hiển thị, thêm dịch vụ mới chưa được bật vì chưa có bảng dịch vụ. Không thay schema hoặc quyền tài chính khác của Staff.

Contract và kiểm thử: [STAFF_WORKFLOW_TESTS.md](postman/STAFF_WORKFLOW_TESTS.md).

## Quản lý khách hàng Staff dùng chung Admin — 04/12/2026

Staff customers dùng cùng module/API MySQL của Admin cho danh sách, thêm, xem, sửa liên hệ và ngừng hoạt động. Năm API khách hàng cho Admin/Staff active, chỉ target users.role=customer; không tác động Admin/Staff, mật khẩu khi sửa hoặc lịch sử đặt sân/hóa đơn. Giữ CSRF/Session, unique email/phone trên mọi tài khoản, kiểm tra thông tin gốc và trạng thái. Không đổi schema, auth, CSS hoặc mở quyền quản lý nhân viên/tài chính.

Giữ bảng/tìm/lọc/phân trang và bố cục Staff, bổ sung đúng form/xác nhận Admin. Số liệu đặt sân/chi tiêu từ DB, rỗng/lỗi rõ ràng, không fallback mẫu hay xóa Storage dùng chung. Chi tiết và 188 HTTP checks cùng hai bộ JavaScript regression: [STAFF_CUSTOMERS_TESTS.md](postman/STAFF_CUSTOMERS_TESTS.md).

## Xóa lượt đặt trong Chi tiết Nhận sân Staff — 04/12/2026

Trang Staff Nhận sân có nút Xóa đặt sân trong Chi tiết và hộp xác nhận. POST cancel_booking.php chuyển confirmed -> cancelled cho đơn chưa nhận sân, chưa thanh toán, chưa có phí dịch vụ/giảm giá; cho phép dọn đơn quá ngày còn confirmed. Đây là xóa khỏi danh sách Nhận sân, không xóa customer hoặc lịch sử bookings/invoices. Danh sách, lịch và trang Thanh toán đọc cùng trạng thái; khung giờ của đơn cancelled không giữ chỗ.

Hóa đơn issued được giữ nguyên vì schema invoices chỉ có issued/paid; API xác nhận thanh toán hiện có chặn booking cancelled. Đơn paid ở booking hoặc invoice, in_use/completed/pending và thông tin hóa đơn không khớp bị 409. Không hoàn tiền, không tự tạo trạng thái hóa đơn/cột mới. DELETE delete_booking.php và các điều kiện xóa vật lý cũ giữ nguyên.

Contract, Postman và kết quả kiểm tra: [STAFF_CHECKIN_CANCEL_TESTS.md](postman/STAFF_CHECKIN_CANCEL_TESTS.md).

## Hóa đơn Staff dùng chung Admin — 04/12/2026

Trang Staff invoices dùng cùng admin/invoices.js và năm API hóa đơn MySQL với Admin: danh sách, xem/in, lập từ đặt sân và xác nhận đã thanh toán bằng tiền mặt/chuyển khoản. Tái dùng đúng ba template lập/xem/thanh toán từ Admin; giữ sidebar, header, CSS và bộ lọc Staff. Không fallback hóa đơn/thanh toán mẫu, không xóa Storage dùng chung.

Các API hóa đơn kiểm tra Session Admin/Staff active và giữ CSRF cho POST; quyền Staff chỉ mở ở năm endpoint hóa đơn, không mở API Thanh toán tổng hợp/nhân viên/cấu hình. Người lập là tài khoản đang đăng nhập; lập lại cùng booking không trùng và giữ người lập cũ. Thanh toán cập nhật invoices và bookings cùng transaction, gửi lại không thu trùng; pending/cancelled hoặc dữ liệu lệch bị chặn như Admin. Không thay schema, auth hay dữ liệu thật để kiểm thử.

Contract và kết quả: [STAFF_INVOICES_TESTS.md](postman/STAFF_INVOICES_TESTS.md).

## Sân Customer từ MySQL — 04/12/2026

Trang customer/courts.html và court-detail.html đọc danh mục courts thật qua GET get_public_courts.php, giữ bộ lọc/sắp xếp/giao diện. Tên, loại, giá DECIMAL, ảnh, mô tả và trạng thái lấy từ bảng courts; hỗ trợ ảnh upload và ảnh mặc định khi chưa có ảnh. Không trộn sân LocalStorage, không fallback mẫu khi API lỗi. Khung giờ trong Chi tiết đọc GET get_public_court_availability.php, chỉ công khai giờ bận, không lộ khách hàng hoặc chi tiết đơn.

Hai API chỉ đọc, dùng PDO chung và không mở quyền quản lý sân. API ghi đặt sân Customer vẫn chưa được nối MySQL theo phạm vi lần này; liên kết mang ID thật, booking.js chặn việc không tìm thấy ID rồi tự chọn một sân mô phỏng khác. Thông báo liên hệ nhân viên được hiển thị thay cho đặt nhầm sân. Các module Customer khác giữ nguồn dữ liệu hiện có.

Contract và kiểm tra: [CUSTOMER_COURTS_TESTS.md](postman/CUSTOMER_COURTS_TESTS.md).

## Đặt sân Customer đầy đủ trên MySQL — 04/12/2026

Customer đặt sân theo 7 bước bằng dữ liệu thật: sân hoạt động, ngày/giờ còn trống, báo giá từ courts.price, phương thức cash/bank, đồng ý chính sách và xác nhận. Theo lựa chọn của người dùng, đơn tự confirmed và lập đúng một invoice trong cùng transaction, luôn unpaid; không chờ Staff duyệt, không tự đánh dấu đã thu tiền. Gửi trùng cùng lượt đặt của chính khách không tạo thêm đơn/hóa đơn. Người đặt/creator/issuer lấy từ phiên Customer thật; cột hóa đơn dùng nhãn Người lập để không gọi khách hàng là nhân viên.

Có lịch cá nhân, tìm/lọc, Chi tiết, xác nhận và hủy đơn thuộc chính tài khoản: chưa sử dụng, chưa thanh toán, trước giờ chơi ít nhất 2 giờ. Hủy giữ booking/invoice để tra cứu, mở lại khung giờ. Admin/Staff đọc cùng booking/invoice; bảng đặt sân và lịch cá nhân cập nhật 15 giây/khi quay lại/tín hiệu tab, lịch sân và hóa đơn tiếp tục cơ chế có sẵn. Chỉ Staff/Admin xác nhận tiền đã thu.

Không thêm schema. Theo phạm vi được chọn, dịch vụ/mã khuyến mãi chưa hỗ trợ và được thông báo/khóa rõ trên form; không lấy giá/khuyến mãi/đơn giả từ Storage. Chưa có cấu hình tài khoản ngân hàng thật, hiển thị hướng dẫn liên hệ nhân viên, không hiển thị số tài khoản mẫu hoặc tích hợp cổng ngân hàng. Trang chủ dùng sân/giá courts thật để các lối vào đặt sân có đúng ID.

Sáu API Customer riêng dùng Session và ownership; không mở create_booking/get_bookings/chi tiết hóa đơn quản trị cho Customer. Contract và kiểm tra: [CUSTOMER_BOOKING_TESTS.md](postman/CUSTOMER_BOOKING_TESTS.md). Các mô tả Customer còn mô phỏng trong các phần lịch sử trước đây đã được thay thế đối với luồng đặt sân này; profile/dịch vụ/khuyến mãi và những module chưa triển khai khác giữ phạm vi riêng.

## Tổng quan Admin từ MySQL — 04/12/2026

Admin dashboard dùng GET get_admin_dashboard.php và admin/overview.js, không lấy số liệu mock bootstrap. Kết nối toàn bộ thẻ: doanh thu hôm nay/tháng, lượt đặt và giờ đã đặt hôm nay, số customer, sử dụng/trống/bảo trì-ngừng sân; biểu đồ doanh thu 7/30 ngày; 6 lịch hôm nay và mọi sân thực tế. Cùng snapshot MySQL, cập nhật 15 giây/focus/tín hiệu workflow/invoices, giữ bộ chọn biểu đồ và giao diện/CSS hiện có.

Doanh thu chỉ từ invoice paid khớp booking paid về thông tin/tiền/phương thức, trạng thái đơn confirmed/in_use/completed; không cộng đơn hủy/pending, chưa thu, dữ liệu lệch hoặc paid thiếu invoice. Ngày ghi nhận dùng invoices.updated_at mà API thu tiền cập nhật; chưa có paid_at riêng, chỉnh invoice trực tiếp có thể làm đổi kỳ thống kê. Không đổi schema. Số customer chỉ users.role=customer, gồm mọi trạng thái; sân dùng status in_use kể cả lượt từ ngày trước chưa trả, ưu tiên đang sử dụng khi phân nhóm để không đếm trùng.

Nút Tạo đặt sân dùng booking.form và form/API thật hiện có, xem Chi tiết đọc lại booking.detail và có liên kết Quản lý đặt sân. Trang Reports giữ phạm vi hiện tại; lineChart chỉ thêm formatter tiền tùy chọn tương thích cũ. Contract và kiểm tra: [ADMIN_DASHBOARD_TESTS.md](postman/ADMIN_DASHBOARD_TESTS.md).

## Tổng quan Staff từ MySQL — 04/12/2026

Staff dashboard dùng GET get_staff_dashboard.php và module admin/overview.js dùng chung với Admin, bỏ bootstrap mock ở riêng trang Tổng quan. Bốn ô hiển thị lượt đặt hôm nay (không gồm cancelled), pending hôm nay, số sân đang in_use / tổng sân và lượt completed có ngày sử dụng hôm nay. Biểu đồ 7/30 ngày đếm theo booking_date, bỏ cancelled và bù 0 ngày không có lịch. Lịch hôm nay tối đa 6 dòng ưu tiên in_use rồi confirmed/pending; liên kết Xem tất cả truy cập bảng đầy đủ.

Các sân đọc courts thật và trạng thái nhận/trả từ bookings: in_use (kể cả lượt ngày trước chưa trả) ưu tiên, sân active không in_use là còn trống, còn lại là bảo trì/ngừng. Hiển thị mọi sân và tỷ lệ sử dụng trên tổng số sân để không đếm trùng. Tự cập nhật 15 giây, khi quay lại tab và nhận tín hiệu thay đổi. Lỗi có thông báo/Thử lại, không hiển thị mock hay giữ số cũ như dữ liệu mới.

Tạo đặt sân và Xem chi tiết dùng API thật hiện có; liên kết đi tới trang Staff, không mở quản lý tài chính Admin. API Staff không trả doanh thu, dữ liệu thanh toán hoặc tổng khách hàng và không phụ thuộc bảng invoices. Không thay CSS/schema/Storage/auth. API Admin giữ quyền riêng và phép tính doanh thu cũ. Contract: [STAFF_DASHBOARD_TESTS.md](postman/STAFF_DASHBOARD_TESTS.md).

## Xác nhận thanh toán trong Trả sân & dịch vụ Staff — 04/12/2026

Theo vị trí mới được yêu cầu, nút Xác nhận thanh toán và form thu tiền đã chuyển sang Trả sân & dịch vụ → Chi tiết. Nhận sân → Chi tiết chỉ giữ Đóng/Xóa đặt sân, không có thao tác thanh toán. Nút thanh toán dành cho đơn in_use/unpaid; dùng create_invoice.php lấy/lập đúng một hóa đơn rồi mở form cash/bank và confirm_invoice_payment.php hiện có. Sau khi thu thành công, Chi tiết/card chuyển paid và khóa thu lại; booking vẫn in_use cho đến khi nhân viên bấm Trả sân.

Giữ xử lý chống gửi trùng, polling, lỗi/thử lại và đối chiếu người khác vừa thu tiền. Trạng thái ghi đồng thời tại booking/invoice, không tự chuyển tiền hoặc tự trả sân. Không thay backend/schema/quyền và giữ nguyên giao diện chính. Tài liệu kiểm tra được cập nhật tại [STAFF_CHECKIN_PAYMENT_TESTS.md](postman/STAFF_CHECKIN_PAYMENT_TESTS.md) (tên file từ lần tích hợp ban đầu; nội dung phản ánh vị trí Trả sân hiện tại).
