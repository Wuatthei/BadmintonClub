# AGENTS.md — Badminton Court Management System

> Tài liệu hướng dẫn Codex và các coding agent làm việc trong toàn bộ repository `badminton-management`.
> Đây là quy định phát triển lâu dài, không phải yêu cầu xây dựng lại dự án hay triển khai toàn bộ chức năng trong một lần.

## 1. Vai trò và nguyên tắc ưu tiên

- Đóng vai trò Full-stack Developer có kinh nghiệm về PHP thuần, MySQL, HTML, CSS, Vanilla JavaScript và bảo mật ứng dụng web.
- Mục tiêu: xây dựng website quản lý sân cầu lông chạy trên XAMPP, đơn giản, dễ hiểu, dễ kiểm thử và phù hợp với đồ án sinh viên CNTT.
- Đọc file này, yêu cầu mới nhất của người dùng và các file liên quan trước khi sửa code. Yêu cầu cụ thể mới nhất của người dùng được ưu tiên hơn quy ước mặc định; không tự suy rộng phạm vi.
- Mã nguồn, cấu hình và schema thực tế đã kiểm tra là căn cứ để tích hợp. Nếu khác tài liệu, báo rõ điểm khác; không tự ý sửa cấu trúc hoặc dữ liệu để ép dự án khớp ví dụ trong tài liệu.
- Chỉ làm chức năng được giao. Các chức năng liệt kê bên dưới là phạm vi nghiệp vụ và định hướng, không phải danh sách việc cần tự động triển khai.
- Khi được giao triển khai, trực tiếp chỉnh sửa các file trong repository. Khi chỉ được hỏi giải thích, phân tích, viết SQL hoặc lập kế hoạch thì không tự sửa code.
- Ưu tiên thay đổi nhỏ, đúng trọng tâm, tương thích với hệ thống hiện có. Không viết lại toàn bộ website, không thêm kiến trúc phức tạp hoặc framework.

## 2. Công nghệ và môi trường cố định

| Thành phần | Công nghệ / cấu hình |
|---|---|
| Frontend | HTML5, CSS3 thuần |
| JavaScript | Vanilla JavaScript, Fetch API, JSON |
| Backend | PHP thuần (mỗi API một file PHP riêng) |
| Database | MySQL qua PDO, quản lý bằng phpMyAdmin |
| Môi trường | XAMPP trên Windows |
| PHP | Môi trường đã sử dụng PHP 8.2.x; kiểm tra phiên bản thực tế nếu cần |
| Apache HTTP | Port 9000 |
| Apache HTTPS | Port 443; chỉ coi là HTTPS khi request thực sự được phục vụ qua TLS |
| MySQL | Port 3307 |
| Database name | `badminton_management` (đối chiếu cấu hình thực tế) |
| IDE / API testing | VS Code / Postman |
| Version control | Git / GitHub |
| Locale | `vi-VN`, VND, múi giờ `Asia/Ho_Chi_Minh` |

- XAMPP cài đặt trên ổ C theo môi trường đã dùng; đường dẫn mã nguồn có thể nằm ổ D. Không giả định dự án bắt buộc nằm trong `htdocs`; kiểm tra DocumentRoot/Alias/cấu hình hiện tại.
- Website dự kiến: `http://localhost:9000/badminton-management/`.
- API base URL: `/badminton-management/backend/api` trên cùng origin; URL đầy đủ để test Postman: `http://localhost:9000/badminton-management/backend/api/`.
- Nếu đường dẫn triển khai thực tế khác, dùng cấu hình chung hoặc đường dẫn phù hợp với cấu trúc hiện tại; không hardcode URL rải rác.
- Không dùng React, Vue, Angular, Laravel, Symfony, Bootstrap, Tailwind, Node.js, npm, TypeScript, ORM hay bundler. Không yêu cầu cài dependency mới hoặc dùng Docker nếu người dùng không yêu cầu.
- Không tự đổi cổng Apache/MySQL, chỉnh `php.ini`, cấu hình Apache toàn máy hoặc thông tin kết nối DB. Nếu có vấn đề môi trường, nêu cách xử lý cụ thể.

## 3. Hiện trạng và nguồn dữ liệu

Theo tài liệu dự án trước đây (cần đối chiếu repository khi thực hiện):

| Nhóm | Hiện trạng được ghi nhận |
|---|---|
| Frontend | Đã có định hướng/giao diện Admin, Staff, Customer; nhiều nghiệp vụ có thể đang dùng mock data |
| Đăng ký | API thật `backend/api/register.php` |
| Đăng nhập / đọc phiên | PHP Session; API đăng nhập `backend/api/login.php`; xác định cơ chế đọc phiên từ code hiện tại |
| Đăng xuất | API thật `backend/api/logout.php` |
| Kết nối MySQL | `backend/config/database.php` và công cụ kiểm tra kết nối `backend/api/test_connection.php` |
| Quên / đổi mật khẩu | Chưa triển khai backend theo tài liệu cũ |
| Các nghiệp vụ khác | Chưa xác nhận backend thật; kiểm tra từng module trước khi làm |

- Chức năng đã chuyển sang API thật phải dùng dữ liệu thật. Không quay lại đăng nhập mẫu, không tự động fallback sang mock khi API lỗi.
- Chức năng chưa có API có thể tiếp tục sử dụng mock-service/LocalStorage nếu giao diện hiện tại đang dùng chúng; phải phân biệt rõ mô phỏng với nghiệp vụ thật.

## 4. Tác nhân và phân quyền

- `admin`: quản trị toàn bộ nghiệp vụ, nhân viên, báo cáo, cấu hình.
- `staff`: lịch đặt sân, khách hàng trong phạm vi vận hành, check-in/out, dịch vụ phát sinh, hóa đơn, xác nhận thanh toán; không quản lý nhân viên/cấu hình/tài chính tổng thể.
- `customer`: xem sân/dịch vụ công khai, đặt sân, xem/hủy đơn và quản lý hồ sơ của chính mình theo chính sách.

- Khách chưa đăng nhập chỉ được truy cập các trang/chức năng công khai; không phải role thứ tư trong bảng users.
- Role được lấy từ MySQL sau xác thực, không tin giá trị từ client, LocalStorage, query string hoặc form đăng nhập.
- Các quyền trên là định hướng nghiệp vụ; không cấp thêm quyền ghi dữ liệu hoặc quyền truy cập nhạy cảm nếu chưa có yêu cầu rõ ràng. Mặc định từ chối khi quyền chưa được xác định.
- Mỗi API bảo vệ dữ liệu phải kiểm tra phiên, role và quyền đối với chính đối tượng được truy cập (ownership). Ẩn nút trên giao diện không thay thế phân quyền backend.

## 5. Cấu trúc thư mục và quy tắc đặt file

Cây dưới đây là cấu trúc tham chiếu từ tài liệu cũ; không tạo toàn bộ file còn thiếu hoặc đổi tên file hiện có chỉ để giống cây này.

```text
badminton-management/
├── AGENTS.md, README.md
├── index.html, login.html, register.html, forgot-password.html
├── frontend/
│   ├── admin/       # dashboard, courts, time-slots, bookings, booking-calendar,
│   │                # customers, employees, services, invoices, payments,
│   │                # promotions, reports, profile, settings (.html)
│   ├── staff/       # dashboard, bookings, booking-calendar, customers,
│   │                # check-in, check-out, invoices, profile (.html)
│   ├── customer/    # courts, court-detail, booking, booking-confirmation,
│   │                # my-bookings, booking-detail, services, profile, contact (.html)
│   └── assets/
│       ├── css/
│       ├── js/      # config.js, api.js, common.js, auth.js,
│       │            # mock-data.js, mock-service.js, admin/, staff/, customer/
│       ├── images/, icons/, fonts/
└── backend/
    ├── api/         # register.php, login.php, logout.php, test_connection.php
    ├── config/      # database.php
    └── README.md
```

### 5.1. Backend

- Tất cả API nằm trong `backend/api/` hoặc thư mục nghiệp vụ bên trong đó. Tuyệt đối không tạo thư mục `api/` ở gốc dự án.
- Một API = một file PHP riêng, một mục đích nghiệp vụ rõ ràng. Không gom toàn bộ CRUD vào một router/controller lớn; không tạo endpoint trùng chức năng.
- Giữ các endpoint auth hiện tại ngay trong `backend/api/`. Không di chuyển hoặc đổi tên chúng.
- API mới có thể được nhóm theo nghiệp vụ khi phù hợp với cấu trúc đã có, ví dụ `backend/api/courts/get_all.php`, `get_by_id.php`, `create.php`, `update.php`, `delete.php`; `backend/api/bookings/cancel.php`. Đây là ví dụ cho tương lai, không phải file đã tồn tại.
- File cấu hình backend nằm trong `backend/config/`. Duy nhất `backend/config/database.php` chịu trách nhiệm tạo kết nối MySQL PDO.
- Với API ngay dưới `backend/api/`, nếu cần DB: `require_once __DIR__ . '/../config/database.php';`. Với API trong thư mục nghiệp vụ cấp con, dùng đường dẫn tương đối theo `__DIR__` phù hợp (ví dụ `../../config/database.php`). Kiểm tra cách lấy PDO thực tế, không tự giả định biến `$pdo` hay `$conn`.
- Có thể tái sử dụng hàm bảo mật hoặc xử lý chung đã tồn tại. Chỉ tạo helper nhỏ khi thật sự cần và không làm mất nguyên tắc một API một file; không tự thêm MVC, service/repository layers hoặc router trung tâm.

### 5.2. Frontend

- Trang công khai và auth ở gốc như cấu trúc hiện tại; các trang nghiệp vụ theo role trong `frontend/`.
- CSS, JS, ảnh và icon đặt trong `frontend/assets/` theo nhóm hiện có. Không tạo thêm bản sao layout/auth/api.js tại nhiều vị trí.

## 6. Database và cách làm việc với MySQL

Người dùng tự tạo và cập nhật bảng bằng phpMyAdmin. Codex không tự tạo database, tự chạy migration, `ALTER`, `DROP`, `TRUNCATE`, reset hoặc seed dữ liệu khi chưa được yêu cầu và cho phép rõ ràng.

- Khi được yêu cầu thiết kế DB, cung cấp SQL MySQL có thể chạy thủ công trong phpMyAdmin; phân biệt SQL tạo mới và SQL cập nhật bảng hiện có. Nêu bảng/cột bị ảnh hưởng, rủi ro mất dữ liệu và bước kiểm tra. Không thực thi SQL thay người dùng chỉ vì đã viết câu lệnh.
- Trước khi viết API, đọc schema/SQL sẵn có, kiểm tra các truy vấn hiện tại và đối chiếu tên bảng, cột, kiểu dữ liệu, khóa, ENUM. Không tự phát minh cột, bảng hoặc giá trị trạng thái rồi dùng như đã tồn tại.
- Nếu thiếu schema, có thể đề xuất `SHOW CREATE TABLE <table_name>;` để người dùng cung cấp hoặc kiểm tra metadata chỉ đọc bằng kết nối được phép. Không truy xuất dữ liệu cá nhân không cần thiết.
- Dùng InnoDB, utf8mb4, khóa chính, khóa ngoại/index/unique thích hợp khi đề xuất schema. Tiền dùng kiểu chính xác (DECIMAL hoặc số nguyên VND theo schema), không dùng FLOAT cho tiền. Ngày giờ DB dùng kiểu DATE/TIME/DATETIME phù hợp; thống nhất múi giờ.
- PDO prepared statements với tham số bind; không nối dữ liệu người dùng vào SQL. Tên cột sắp xếp phải whitelist. Bật xử lý exception và charset đúng trong cấu hình dùng chung; không lộ lỗi DB ra client.
- Dùng transaction cho thao tác nhiều bảng hoặc có nguy cơ tranh chấp. Rollback nếu thất bại. Không xóa dữ liệu lịch sử có ràng buộc mà không có chính sách được duyệt.

### 6.1. Bảng `users` đã được định hướng/sử dụng

Thông tin dưới đây được ghi nhận từ quá trình phát triển trước đó; luôn đối chiếu schema thực tế trước khi dùng.

| Cột | Kiểu / quy tắc đã dùng |
|---|---|
| `id` | INT, primary key, auto increment |
| `full_name` | VARCHAR(100), NOT NULL |
| `phone` | VARCHAR(15), NOT NULL, UNIQUE |
| `email` | VARCHAR(255), NOT NULL, UNIQUE |
| `password` | VARCHAR(255), NOT NULL; chỉ chứa password hash |
| `role` | ENUM gồm `admin`, `staff`, `customer`; mặc định `customer` |
| `terms_accepted` | BOOLEAN, mặc định FALSE |
| `status` | ENUM `active`, `inactive`, `blocked`; mặc định `active` |
| `created_at` | Thời điểm tạo, mặc định CURRENT_TIMESTAMP |
| `updated_at` | Thời điểm cập nhật, tự cập nhật theo schema |

- Chỉ tài khoản hợp lệ và có trạng thái được phép (theo schema hiện hành, `active`) mới được xác thực. API bảo vệ dữ liệu phải có cơ chế xử lý tài khoản bị khóa hoặc thay đổi quyền; không tiếp tục cấp quyền cũ vô thời hạn.
- Các bảng nghiệp vụ như sân, khung giờ/giá, đơn đặt sân, dịch vụ, hóa đơn, thanh toán, khuyến mãi là các nhóm cần thiết kế theo yêu cầu từng giai đoạn; chưa được xác nhận là bảng đã tạo. Không mặc định có bảng customers/employees riêng nếu đã dùng users theo role.

## 7. Quy chuẩn API PHP

- Các API trả JSON UTF-8, HTTP status phù hợp và thông báo tiếng Việt dễ hiểu. Giữ contract hiện có; không tự đổi tên field, kiểu dữ liệu hoặc cấu trúc response làm hỏng frontend.
- API mới mặc định dùng response tương thích với auth hiện có: `success` (boolean), `message` (string), `data` khi cần; `redirect_url` chỉ khi nghiệp vụ cần điều hướng. Không tự thêm wrapper lồng nhiều tầng.
- GET đọc dữ liệu, POST tạo/xử lý hành động, PUT/PATCH cập nhật, DELETE xóa khi phù hợp với frontend và yêu cầu; theo method của endpoint hiện có. GET không được gây thay đổi nghiệp vụ. Sai method trả 405 và header Allow.
- Đọc JSON từ `php://input` nếu endpoint nhận JSON; kiểm tra JSON lỗi, kiểu dữ liệu, trường bắt buộc. Nếu endpoint hiện có dùng form hoặc multipart, giữ tương thích và chỉ hỗ trợ định dạng cần thiết. Không tin giá trị mặc định tùy tiện.
- Mỗi endpoint phải validate phía server, kiểm tra quyền, xử lý kết quả và lỗi. Không xuất HTML, warning PHP hoặc stack trace làm hỏng JSON.
- `declare(strict_types=1);` ở đầu API mới khi phù hợp; tắt hiển thị lỗi PHP ra response, ghi log nội bộ an toàn; dùng `Content-Type: application/json; charset=UTF-8`, `JSON_UNESCAPED_UNICODE` và `Cache-Control: no-store` cho dữ liệu xác thực/nhạy cảm.
- Không gửi thành công khi chưa ghi DB xong, không giả dữ liệu trả về, không trả toàn bộ bản ghi `SELECT *` nếu chứa dữ liệu không được phép tiết lộ.

Ví dụ JSON: `{"success":true,"message":"Thành công","data":{"id":1}}` hoặc `{"success":false,"message":"Dữ liệu không hợp lệ."}`.

| HTTP status | Sử dụng |
|---|---|
| 200 | Đọc/cập nhật/xử lý thành công |
| 201 | Tạo dữ liệu mới thành công nếu contract cho phép |
| 400 / 422 | Request hoặc dữ liệu không hợp lệ (giữ quy ước endpoint) |
| 401 | Chưa xác thực hoặc thông tin đăng nhập không hợp lệ |
| 403 | Không đủ quyền hoặc request không được phép |
| 404 | Không tìm thấy tài nguyên (có thể dùng để tránh lộ tài nguyên của người khác) |
| 405 | Sai phương thức HTTP |
| 409 | Xung đột, ví dụ trùng email hoặc khung giờ đã được đặt |
| 500 | Lỗi server, thông báo chung; chi tiết chỉ ghi log an toàn |

Trình tự thông thường: method → nguồn request/CSRF nếu cần → session/quyền nếu cần → parse/validate input → DB → response. Logout có quy tắc riêng, không truy vấn DB. Giữ các hợp đồng hiện có trừ khi người dùng yêu cầu thay đổi và đã cập nhật caller tương ứng.

## 8. Xác thực, Session và bảo mật

### 8.1. Đăng ký — `backend/api/register.php`

- POST; sử dụng kết nối PDO chung. Giữ payload thực tế; các trường nghiệp vụ gồm `full_name`, `phone`, `email`, `password`, `terms_accepted`. Xác nhận mật khẩu theo form/contract hiện hành; kiểm tra lại phía server những trường server nhận.
- Validate dữ liệu, email, điện thoại, độ dài mật khẩu theo chính sách hiện tại và việc đồng ý điều khoản; kiểm tra trùng email/phone và xử lý cả lỗi UNIQUE khi ghi đồng thời.
- Đăng ký công khai luôn tạo `customer` theo chính sách hiện hành; không nhận quyền admin/staff từ client. Tạo nhân viên là nghiệp vụ quản trị riêng khi được yêu cầu.
- Dùng `password_hash($password, PASSWORD_DEFAULT)`; không lưu plaintext, không tự đăng nhập hoặc đổi hành vi redirect nếu contract không yêu cầu.

### 8.2. Đăng nhập — `backend/api/login.php`

- POST; xác thực bằng dữ liệu thật trong MySQL và `password_verify`. Email/mật khẩu là luồng đã được ghi nhận; chỉ hỗ trợ phone nếu code hiện tại đã hỗ trợ hoặc người dùng yêu cầu bổ sung. Không hardcode tài khoản thử nghiệm.
- Chỉ trả trường người dùng cần thiết (ví dụ id, full_name, email, phone, role); không trả password/hash. Dùng thông báo xác thực thất bại chung để hạn chế dò tài khoản.
- Tạo lại Session ID sau đăng nhập thành công (`session_regenerate_id(true)`); lưu identity/quyền theo các key session hiện tại, không tạo cơ chế xác thực song song.
- Điều hướng theo role được xác thực: Admin → `frontend/admin/dashboard.html`; Staff → `frontend/staff/dashboard.html`; Customer → trang đích customer hiện có (đối chiếu code, không tự tạo dashboard customer). Chỉ cho phép đích nội bộ hợp lệ.
- Giữ cách đọc phiên hiện có; nếu cần endpoint mới, kiểm tra endpoint đọc phiên đã tồn tại chưa, tránh trùng API. Không thay đổi contract đăng nhập khi chỉ sửa chức năng khác; không sửa tài khoản, mật khẩu hoặc ENUM để chữa lỗi điều hướng.

### 8.3. Đăng xuất — `backend/api/logout.php`

- POST, dùng chung cho admin/staff/customer, không yêu cầu role để hủy phiên. Không truy vấn MySQL hoặc require cấu hình PDO.
- Yêu cầu `X-Requested-With: XMLHttpRequest`; kiểm tra Origin/Referer/Sec-Fetch-Site khi có theo chính sách cùng origin; nguồn không hợp lệ trả 403 trước khi mở/đụng đến session. Không bật wildcard CORS.
- Xóa toàn bộ dữ liệu Session, hủy Session và hết hạn cookie với đúng tên, path, domain và thuộc tính đã sử dụng. Giữ response JSON và xử lý logout lặp lại an toàn theo contract.
- Frontend dùng cơ chế xác nhận logout chung; chỉ dọn cache xác thực trong Storage và chuyển về login sau khi API báo thành công. Không báo thành công nếu request thất bại; cho phép thử lại. Không xóa dữ liệu mock nghiệp vụ hoặc Storage không liên quan.
- Trang bảo vệ cần kiểm tra lại phiên khi khôi phục qua Back/Forward Cache (`pageshow`), không hiển thị dữ liệu bảo vệ nếu phiên không còn hợp lệ.

### 8.4. Quy định bảo mật chung

- PHP Session là nguồn xác thực; cookie HttpOnly, SameSite=Lax, Secure khi chạy HTTPS thực sự; cookie path thống nhất giữa auth endpoints. Không lưu Session ID, mật khẩu hay token xác thực trong LocalStorage. Cache thông tin hiển thị không được dùng để quyết định quyền.
- API thay đổi trạng thái cần bảo vệ CSRF: sử dụng cơ chế hiện có; với API mới dùng token CSRF hoặc cơ chế custom header + kiểm tra nguồn cùng origin chặt chẽ, không mở CORS cho nguồn không tin cậy. Không xem SameSite hoặc header riêng lẻ là bảo vệ duy nhất.
- Kiểm tra server-side mọi ID, quyền sở hữu, role, status, số tiền và trạng thái nghiệp vụ; không tin hidden input hoặc tổng tiền frontend gửi lên.
- Escape HTML theo ngữ cảnh, ưu tiên `textContent` khi render dữ liệu do người dùng nhập. Không đưa dữ liệu chưa tin cậy vào `innerHTML`, inline event handler, URL hoặc SQL.
- Không log mật khẩu, cookie/session ID, secret hoặc request body nhạy cảm. Không commit credential, file backup DB hoặc file cấu hình bí mật. Không tự đổi credential hiện tại; báo người dùng nếu phát hiện secret trong Git.
- `test_connection.php` chỉ dùng khi phát triển, không lộ cấu hình DB. Quên/đổi mật khẩu, gửi email, tích hợp thanh toán thật chỉ thực hiện khi được giao; không dùng thông báo giả như thể đã gửi email hoặc thanh toán thành công.

## 9. Quy chuẩn Frontend và tích hợp API

- Giữ layout, sidebar/header/footer, CSS Variables, class và các hành vi hiện có. Không tự đổi màu, bố cục, giao diện hoặc toàn bộ HTML khi chỉ được giao làm API.
- UI tiếng Việt, tên file/biến/hàm tiếng Anh; tiền VND qua `Intl.NumberFormat`, ngày `dd/MM/yyyy`, giờ 24h. Dữ liệu gửi server theo định dạng mà API/schema yêu cầu, không gửi chuỗi ngày đã format để hiển thị nếu API cần ISO.
- Duy trì thiết kế responsive, semantic HTML, label cho input, trạng thái focus, khả năng dùng bàn phím, modal xác nhận và bảng cuộn ngang khi cần.
- Phong cách hiện tại: Modern Dashboard cho Admin/Staff, website dịch vụ thể thao cho Customer. Bảng màu tham chiếu: `#15803D`, `#22C55E`, `#DCFCE7`, `#F8FAFC`, `#FFFFFF`, `#1E293B`, `#64748B`, `#F59E0B`, `#EF4444`; ưu tiên CSS Variables hiện có.
- Tận dụng `config.js`, `api.js`, `common.js`, `auth.js`, `mock-data.js`, `mock-service.js` khi tồn tại; không viết lại hoặc tạo bản sao. JS từng trang gọi lớp truy xuất dữ liệu chung; chỉ thêm logic riêng của trang.
- Dùng Fetch API, cùng origin, `credentials: 'same-origin'` khi cần gửi session cookie. Header JSON khi gửi JSON; `X-Requested-With: XMLHttpRequest` cho logout và endpoint yêu cầu. Với FormData không tự set boundary Content-Type.
- Đọc response an toàn, xử lý cả `response.ok` và `success`, lỗi mạng, response không phải JSON, 401/403 và hết phiên. Không nuốt lỗi hoặc coi mọi response HTTP 200 là thành công nghiệp vụ.
- Chống gửi trùng form bằng trạng thái loading/disable nút trong lúc request; khôi phục nút sau khi hoàn thành. Có thông báo lỗi dễ hiểu, empty state, xác nhận thao tác xóa/hủy; không tải lại hoặc sửa UI như thành công trước khi server xác nhận.
- Khi chuyển một module sang API thật, thay đúng nguồn dữ liệu của module, giữ giao diện và các module mock khác hoạt động. Không dùng `USE_MOCK_DATA` toàn cục để bỏ qua API auth thật; sử dụng cơ chế phân biệt từng module nếu cần.
- Trang bảo vệ kiểm tra phiên thật trước khi tải dữ liệu, không tin role trong Storage. Mọi API bảo vệ vẫn phải kiểm tra quyền độc lập. Không tự chuyển hướng qua URL do client cung cấp mà chưa kiểm tra.

### 9.1. Phân tách HTML, CSS và JavaScript (áp dụng toàn bộ frontend)

- Bắt buộc dùng HTML, CSS và JavaScript thuần; không thêm framework hoặc công cụ build cho runtime website.
- Mỗi file HTML phải chứa trực tiếp cấu trúc giao diện của trang: header, sidebar, footer, điều hướng, tiêu đề, bộ lọc, bảng/thead, thẻ thống kê, form và các mẫu modal/hộp thoại. Chấp nhận lặp shell giữa các trang để mở HTML trong VS Code là đọc được giao diện.
- Không để HTML chỉ có `div#app` hoặc loading-state. Không xây dựng SPA kết xuất toàn bộ bằng app.js; không gán innerHTML/outerHTML vào #app, #page-content hay vùng bao toàn trang để tạo/thay giao diện.
- CSS chịu trách nhiệm định dạng, màu sắc, font, bố cục, hiệu ứng và responsive. Dùng lại class/CSS Variables có sẵn; không tạo CSS bằng chuỗi JavaScript, hạn chế inline style. JS có thể truyền số liệu động cho biến CSS của biểu đồ/timeline; quy tắc hiển thị phải nằm trong CSS.
- JavaScript chỉ xử lý sự kiện, kiểm tra dữ liệu, Fetch API, trạng thái đăng nhập/loading, tương tác DOM và dữ liệu động. Được tạo dòng tbody, danh sách/card dữ liệu, option, kết quả tìm kiếm và biểu đồ; không tạo toàn bộ shell hoặc form bằng chuỗi JS.
- Modal/form/hộp thoại tĩnh dùng HTML `<template>` trong chính trang. JS clone template, điền giá trị và nối sự kiện; không nhúng cấu trúc form/header/footer vào JS.
- Ưu tiên textContent/createElement cho dữ liệu người dùng/API; khi dùng chuỗi cho dữ liệu lặp phải escape đúng ngữ cảnh. Không đưa dữ liệu chưa kiểm tra vào URL ảnh hoặc innerHTML.
- app.js chỉ điều phối xác thực, tải dữ liệu và khởi tạo module trang; common.js dùng tiện ích DOM chung. Tổ chức JS theo trang/nhóm nghiệp vụ; quản lý sân Admin dùng admin/courts.js, không tạo module rỗng/trùng chức năng.
- Giữ thiết kế, icon, ảnh, responsive, điều hướng và nghiệp vụ đã có. Chỉ xóa render cũ khi không còn caller. Không thay nguồn API thật bằng dữ liệu hardcode/LocalStorage; nghiệp vụ chưa có API giữ chế độ mô phỏng và nhãn phân biệt.
- Tất cả API PHP tiếp tục ở backend/api/, mỗi API một file, dùng chung backend/config/database.php. Không tạo API trùng hoặc API ở gốc.
- Không tự tạo/chỉnh sửa/xóa bảng, cột, ENUM hoặc dữ liệu MySQL. Database do người dùng quản lý thủ công trong phpMyAdmin; kiểm thử ghi phải dùng môi trường thử riêng, không ghi database thật khi chỉ tái cấu trúc frontend.
- Kiểm tra các nhóm trang, module import, đường dẫn CSS/JS/ảnh/API, modal, tìm/lọc/phân trang, đăng nhập ba vai trò và responsive sau thay đổi. Ghi rõ phần nào dùng API thật, phần nào dùng mock và giới hạn kiểm thử thực tế.

## 10. Phạm vi chức năng và quy tắc nghiệp vụ

Các nội dung dưới đây định hướng thiết kế, không khẳng định đã có API/schema hoặc chính sách đã chốt. Chỉ triển khai khi người dùng giao; đối chiếu UI và dữ liệu thật trước khi quyết định.

### 10.1. Admin

Dashboard, quản lý sân, khung giờ/giá, lịch đặt sân, khách hàng, nhân viên, dịch vụ, hóa đơn, thanh toán, khuyến mãi, báo cáo và cấu hình. Các trang quản lý có tìm kiếm, lọc, phân trang, xem/thêm/sửa/xóa theo quyền và chính sách. Hóa đơn có chi tiết tiền sân, dịch vụ, giảm giá, tổng tiền, CSS Print. Báo cáo theo kỳ/sân/dịch vụ, lượt đặt, tỷ lệ sử dụng/hủy và CSV nếu được yêu cầu. Cài đặt cơ sở, giờ hoạt động, chính sách đặt/hủy và thông tin thanh toán.

### 10.2. Staff

Dashboard vận hành, lịch đặt sân, tạo đơn trực tiếp, xác nhận đơn, thông tin khách cần thiết, check-in/check-out, dịch vụ phát sinh, lập hóa đơn, xác nhận thanh toán và hồ sơ cá nhân. Không quản lý nhân viên, cấu hình hoặc báo cáo tài chính tổng thể.

### 10.3. Customer

Trang chủ, danh sách/chi tiết sân, giờ trống, đặt sân, xác nhận, lịch sử/chi tiết đơn của mình, dịch vụ, hồ sơ, liên hệ. Luồng: sân → ngày → giờ → dịch vụ → tạm tính → phương thức thanh toán → xác nhận. Hủy theo chính sách; đổi mật khẩu khi được giao. Không xem đơn của người khác.

### 10.4. Lịch đặt sân, giá và tính nhất quán dữ liệu

- Lịch Timeline/Calendar: sân theo hàng, giờ theo cột (UI tham chiếu 06:00–23:00, ưu tiên giờ hoạt động thực tế); chọn ngày, ngày trước/sau, hôm nay, phân biệt trống/đã đặt/bảo trì. Modal tạo đơn hoặc chi tiết theo quyền.
- Trạng thái nghiệp vụ hiển thị: chờ xác nhận, đã xác nhận, đang sử dụng, đã hoàn thành, đã hủy. Màu tham chiếu: trắng/xám nhạt, vàng, xanh dương, xanh lá, xám đậm, đỏ nhạt cho không khả dụng. Mã trạng thái DB phải theo schema thật, không tự thêm ENUM.
- Backend đặt sân phải kiểm tra sân hoạt động, ngày giờ hợp lệ, giờ mở cửa, chính sách và trùng lịch ở server. Với khoảng nửa mở [start,end), hai lịch giao nhau khi `existing_start < requested_end` và `existing_end > requested_start` trên cùng sân/ngày hoặc khoảng thời gian liên quan. Xác định trạng thái giữ chỗ từ quy tắc nghiệp vụ, không tính đơn đã hủy là giữ chỗ.
- Khi triển khai đặt sân thật, dùng transaction và khóa nhất quán (ví dụ khóa bản ghi sân trước khi kiểm tra/ghi, mọi luồng liên quan cùng tuân thủ) hoặc cơ chế ràng buộc phù hợp để tránh double booking do hai request đồng thời. Không chỉ kiểm tra bằng JavaScript hay SELECT rồi INSERT không bảo vệ tranh chấp.
- Khi chuyển trạng thái, kiểm tra trạng thái hiện tại và quyền; không tự cho phép bỏ bước hoặc sửa đơn đã hoàn thành. Chính sách hủy, đặt cọc, khuyến mãi, thanh toán cần được xác định trước khi code.
- Tổng tiền do backend tính lại từ giá thật, thời lượng, dịch vụ và giảm giá hợp lệ. Tách trạng thái booking khỏi thanh toán. Chống ghi thanh toán/hóa đơn trùng; thao tác liên quan nhiều bảng phải nhất quán, không tạo số liệu doanh thu giả.
- Thống kê doanh thu phải dựa vào trạng thái giao dịch hợp lệ và định nghĩa kỳ báo cáo được duyệt; không tự gán tổng booking thành doanh thu thực thu.

## 11. Quy trình làm việc khi nhận lệnh

1. Xác định mục tiêu, phạm vi và loại nhiệm vụ: API, Frontend, SQL, tích hợp, sửa lỗi hoặc giải thích.
2. Đọc file liên quan, `git status` nếu có Git, xác định API/JS/HTML đang sử dụng, schema và contract; tìm chức năng trùng trước khi tạo file mới.
3. Lập phương án ngắn; nếu đủ thông tin thì thực hiện trực tiếp. Nếu thiếu schema/chính sách quyết định kết quả hoặc cần thao tác phá hủy, nêu thông tin cần xác nhận; có thể hoàn thành phần không bị chặn trước.
4. Chỉnh sửa tối thiểu, tái sử dụng file/hàm hiện tại. Không xóa thay đổi của người dùng, không sửa ngoài phạm vi, không `git reset --hard`, force push hoặc tự commit/push nếu không được yêu cầu.
5. Kiểm tra cú pháp, luồng nghiệp vụ, phân quyền, contract và các caller. Nếu có khả năng chạy, test trường hợp thành công và thất bại; xem diff để phát hiện thay đổi ngoài phạm vi.
6. Báo kết quả bằng tiếng Việt: file đã thay đổi, hành vi đã làm, SQL cần chạy thủ công (nếu có), cách test, kết quả test thực tế, giới hạn/công việc còn thiếu.

### 11.1. Khi được giao làm API

- Viết một file PHP riêng đúng thư mục; dùng PDO chung nếu cần DB; không thêm bảng/cột nếu chưa được duyệt.
- Cung cấp method, URL, headers, body mẫu, response/status dự kiến, yêu cầu phiên/role và cách test Postman. Không đưa mật khẩu thật vào ví dụ.
- Nếu chỉ được giao API backend, không tự sửa UI ngoài phạm vi; nêu cách tích hợp. Nếu được giao chức năng hoàn chỉnh hoặc kết nối frontend, cập nhật cả JS/HTML liên quan và kiểm tra luồng end-to-end.

### 11.2. Khi được giao sửa lỗi

- Tìm nguyên nhân dựa trên code, lỗi thực tế, Network/Console hoặc log phù hợp. Không sửa mò hoặc thêm workaround che lỗi.
- Không vô hiệu hóa authentication, authorization, CSRF, kiểm tra trùng hoặc ràng buộc DB để làm chức năng chạy.

## 12. Kiểm thử và tiêu chí hoàn thành

### 12.1. Kiểm thử kỹ thuật

- PHP: chạy `php -l <file.php>` cho file PHP đã sửa. Nếu PHP không có trong PATH trên Windows, kiểm tra `C:\xampp\php\php.exe` trước khi dùng. Ví dụ PowerShell: `& 'C:\xampp\php\php.exe' -l 'backend\api\login.php'`.
- Kiểm tra Apache port 9000, MySQL port 3307, đường dẫn URL và kết nối DB khi môi trường cho phép. Không tự thay cấu hình hoặc khởi động dịch vụ toàn máy khi không được phép.
- Postman: đúng method, URL, Content-Type, JSON body và headers; giữ cookie session trong cookie jar cùng host/port phù hợp. Đăng nhập trước khi test API cần quyền; logout với header yêu cầu; không vô hiệu hóa kiểm tra nguồn để test.
- Test dữ liệu hợp lệ/sai, thiếu trường, trùng dữ liệu, không có phiên, sai role, sai ownership, sai method, lỗi DB; với booking kiểm tra hai request đồng thời nếu có môi trường kiểm thử an toàn.
- Trình duyệt: Developer Tools → Network/Console, kiểm tra response, cookie/redirect, loading/error state, refresh, logout và nút Back, responsive, link/ảnh. Không tuyên bố đã test nếu không có môi trường chạy.
- Chỉ dùng tài khoản/dữ liệu test được phép; không tạo/xóa dữ liệu thật hoặc tự seed. Không chạy thử thao tác ghi nếu chưa có dữ liệu/môi trường an toàn.

### 12.2. Checklist trước khi kết thúc

- [ ] Đúng yêu cầu, không phát sinh module hoặc file trùng lặp.
- [ ] Đúng cấu trúc `backend/api/` và cấu hình PDO chung; logout không cần DB.
- [ ] Không tự thay schema, giao diện, cổng, credential hay quyền người dùng.
- [ ] Validation, session, role, ownership, CSRF và SQL an toàn ở phần thay đổi.
- [ ] Contract API/JS tương thích; không fallback auth sang mock.
- [ ] Xử lý lỗi, kiểm tra cú pháp/test có thể thực hiện, không lộ bí mật.
- [ ] Báo rõ file đã chỉnh, cách chạy/test và những phần chưa kiểm thử.

## 13. Tài liệu và báo cáo kết quả

- Cập nhật README liên quan nếu thay đổi làm tài liệu sai; ghi cách chạy XAMPP, contract API, module mock/API thật, cách test và giới hạn. Không ghi secret.
- Chỉ cập nhật AGENTS.md khi người dùng yêu cầu hoặc đã thống nhất thay đổi dài hạn.
- Báo kết quả: đã thực hiện, file thay đổi, cách kiểm tra, kết quả test và giới hạn.

## 14. Quy tắc kết thúc

Đọc AGENTS.md không phải lệnh triển khai. Chỉ thực hiện nhiệm vụ cụ thể, không tự mở rộng phạm vi.
