# NHIỆM VỤ: PHÁT TRIỂN CHỨC NĂNG XEM, SỬA VÀ XÓA SÂN CẦU LÔNG DÀNH CHO ADMIN

## 1. Bối cảnh nhiệm vụ

Hãy đọc file AGENTS.md và kiểm tra toàn bộ cấu trúc mã nguồn hiện tại của dự án badminton-management trước khi thực hiện.

Hiện tại, tôi đã triển khai chức năng thêm sân cầu lông và lưu thông tin sân vào cơ sở dữ liệu MySQL.

Tại trang quản lý sân cầu lông của Admin, trong bảng danh sách sân, cột "Thao tác" hiện đang hiển thị dòng chữ "Đã lưu MySQL".

Bây giờ tôi muốn loại bỏ dòng chữ này và thay thế bằng ba nút chức năng trên mỗi dòng dữ liệu:

- Xem: Xem chi tiết thông tin sân cầu lông.
- Sửa: Chỉnh sửa thông tin sân cầu lông.
- Xóa: Xóa sân cầu lông.

Hãy triển khai đầy đủ cả frontend và backend cho ba chức năng này, kết nối với cơ sở dữ liệu MySQL thật.

## 2. Công nghệ và môi trường phát triển

- Tên dự án: badminton-management.
- Frontend: HTML/CSS thuần.
- Backend: PHP thuần.
- JavaScript: Fetch API.
- Database: MySQL.
- Database Name: badminton_management.
- Công cụ quản lý database: phpMyAdmin.
- Môi trường: XAMPP.
- Apache HTTP Port: 9000.
- Apache HTTPS Port: 443.
- MySQL Port: 3307.
- Kết nối database: PDO.
- Xác thực: PHP Session.
- Kiểm thử API: Postman.

Không sử dụng framework hoặc thư viện không cần thiết.

## 3. Cấu trúc cơ sở dữ liệu hiện tại

Tôi đã tạo bảng courts thủ công trên phpMyAdmin bằng đoạn SQL sau:

```sql
USE badminton_management;

CREATE TABLE IF NOT EXISTS courts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    court_code VARCHAR(20) NOT NULL UNIQUE,
    court_name VARCHAR(100) NOT NULL,
    court_type ENUM('standard', 'premium')
        NOT NULL DEFAULT 'standard',
    price DECIMAL(12,2) NOT NULL,
    image VARCHAR(255) DEFAULT NULL,
    description TEXT DEFAULT NULL,
    status ENUM('active', 'maintenance', 'inactive')
        NOT NULL DEFAULT 'active',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB
DEFAULT CHARSET=utf8mb4
COLLATE=utf8mb4_unicode_ci;
```

Yêu cầu bắt buộc:

- Sử dụng đúng bảng courts hiện có.
- Không tạo lại bảng courts.
- Không thay đổi tên thuộc tính.
- Không thay đổi kiểu dữ liệu.
- Không tạo thêm bảng dữ liệu.
- Không tạo migration.
- Không tự ý thêm dữ liệu mẫu.
- Không xóa dữ liệu hiện có ngoài những sân được Admin chủ động xác nhận xóa.

## 4. Quy định cấu trúc mã nguồn

Tất cả API phải được đặt trong thư mục backend/api/.

Tạo hoặc hoàn thiện ba file API sau:

```text
backend/
├── api/
│   ├── register.php
│   ├── login.php
│   ├── logout.php
│   ├── create_court.php
│   ├── get_courts.php
│   ├── get_court_detail.php
│   ├── update_court.php
│   └── delete_court.php
├── config/
│   └── database.php
└── uploads/
    └── courts/
```

Sử dụng lại file kết nối:

```php
require_once __DIR__ . '/../config/database.php';
```

Kiểm tra biến PDO thực tế trong file database.php trước khi sử dụng.

Quy định:

- Mỗi API được viết trong một file PHP riêng biệt.
- Không tạo thư mục api ở thư mục gốc.
- Không tạo thêm file kết nối database.
- Không chia API thành controller, model, service hoặc repository.
- Nếu API tương ứng đã tồn tại thì kiểm tra và hoàn thiện, không tạo file trùng lặp.
- Sử dụng lại middleware hoặc helper xác thực hiện có nếu phù hợp.

## 5. Kiểm tra xác thực và phân quyền

Cả ba chức năng xem, sửa và xóa trong phạm vi nhiệm vụ này đều dành riêng cho Admin.

Hãy sử dụng cơ chế PHP Session hiện tại của dự án.

Yêu cầu:

- Chưa đăng nhập: trả về HTTP 401 Unauthorized.
- Đăng nhập với vai trò staff hoặc customer: trả về HTTP 403 Forbidden.
- Tài khoản không có trạng thái active: từ chối truy cập.
- Chỉ Admin đang hoạt động mới được thực hiện các API này.
- Kiểm tra quyền hạn tại backend.
- Không tin tưởng role hoặc user_id do frontend gửi lên.
- Sử dụng lại cơ chế chống CSRF hiện có hoặc triển khai biện pháp phù hợp cho các API thay đổi dữ liệu.

## 6. Chỉnh sửa giao diện cột Thao tác

Kiểm tra file frontend/admin/courts.html và các file CSS, JavaScript liên quan.

Tìm và loại bỏ dòng chữ "Đã lưu MySQL" trong cột Thao tác của bảng danh sách sân.

Thay thế bằng ba nút:

- Nút Xem: màu xanh dương, sử dụng icon con mắt.
- Nút Sửa: màu vàng hoặc cam, sử dụng icon chỉnh sửa.
- Nút Xóa: màu đỏ, sử dụng icon thùng rác.

Ưu tiên sử dụng hệ thống icon, class CSS và phong cách giao diện hiện có.

Mỗi nút phải được liên kết với đúng id của sân trong database.

Ví dụ cấu trúc HTML:

```html
<td class="court-actions">
  <button type="button" class="btn-view" data-id="1">Xem</button>

  <button type="button" class="btn-edit" data-id="1">Sửa</button>

  <button type="button" class="btn-delete" data-id="1">Xóa</button>
</td>
```

Giá trị data-id phải được lấy động từ dữ liệu MySQL thông qua API, không được hardcode.

Ba nút phải được hiển thị trên tất cả các dòng dữ liệu sân, bao gồm những sân vừa được thêm mới.

## 7. API xem chi tiết sân cầu lông

### 7.1. Thông tin API

File:

```text
backend/api/get_court_detail.php
```

Method: GET.

URL dự kiến:

```text
http://localhost:9000/badminton-management/backend/api/get_court_detail.php?id=1
```

Tham số đầu vào: id của sân cầu lông.

### 7.2. Xử lý nghiệp vụ

- Kiểm tra phương thức HTTP.
- Kiểm tra PHP Session và quyền Admin.
- Kiểm tra id là số nguyên dương hợp lệ.
- Sử dụng PDO Prepared Statements.
- Tìm kiếm sân trong bảng courts theo id.
- Nếu sân không tồn tại, trả về HTTP 404.
- Nếu tìm thấy, trả về đầy đủ thông tin sân.

Câu lệnh SQL tham khảo:

```sql
SELECT
    id,
    court_code,
    court_name,
    court_type,
    price,
    image,
    description,
    status,
    created_at,
    updated_at
FROM courts
WHERE id = :id
LIMIT 1;
```

### 7.3. Response thành công

HTTP 200 OK.

```json
{
  "success": true,
  "message": "Lấy thông tin sân thành công.",
  "data": {
    "id": 1,
    "court_code": "SAN01",
    "court_name": "Sân 01",
    "court_type": "standard",
    "price": "80000.00",
    "image": null,
    "description": "Sân cầu lông tiêu chuẩn",
    "status": "active",
    "created_at": "2026-12-02 10:00:00",
    "updated_at": "2026-12-02 10:00:00"
  }
}
```

### 7.4. Kết nối giao diện nút Xem

Khi Admin nhấn nút "Xem":

- Lấy id của sân tương ứng.
- Gọi API get_court_detail.php.
- Hiển thị modal xem chi tiết sân cầu lông.
- Hiển thị hình ảnh sân nếu có.
- Hiển thị mã sân, tên sân, loại sân, đơn giá, mô tả, trạng thái, ngày tạo và ngày cập nhật.
- Định dạng đơn giá theo VNĐ.
- Hiển thị loại sân và trạng thái bằng tiếng Việt.
- Có nút "Đóng" để đóng modal.

Modal xem chi tiết chỉ cho phép xem thông tin, không cho phép chỉnh sửa dữ liệu.

## 8. API chỉnh sửa sân cầu lông

### 8.1. Thông tin API

File:

```text
backend/api/update_court.php
```

Method: POST.

Request Content-Type: multipart/form-data.

URL dự kiến:

```text
http://localhost:9000/badminton-management/backend/api/update_court.php
```

Sử dụng POST kết hợp multipart/form-data vì chức năng chỉnh sửa có hỗ trợ thay đổi hình ảnh và cần sử dụng $\_POST, $\_FILES trong PHP thuần.

### 8.2. Dữ liệu đầu vào

| Thuộc tính  | Bắt buộc |
| ----------- | -------- |
| id          | Có       |
| court_code  | Có       |
| court_name  | Có       |
| court_type  | Có       |
| price       | Có       |
| image       | Không    |
| description | Không    |
| status      | Có       |

Không cho phép frontend chỉnh sửa created_at hoặc updated_at trực tiếp.

### 8.3. Kiểm tra dữ liệu

- id phải là số nguyên dương.
- Sân cần chỉnh sửa phải tồn tại.
- court_code không được để trống và tối đa 20 ký tự.
- court_name không được để trống và tối đa 100 ký tự.
- court_type chỉ nhận standard hoặc premium.
- price phải là số hợp lệ, không âm và phù hợp với DECIMAL(12,2).
- description có thể để trống.
- status chỉ nhận active, maintenance hoặc inactive.
- Kiểm tra các dữ liệu đầu vào tại cả frontend và backend.

### 8.4. Kiểm tra trùng mã sân

Khi chỉnh sửa mã sân, phải kiểm tra mã sân mới có bị trùng với sân khác hay không.

Câu lệnh SQL tham khảo:

```sql
SELECT id
FROM courts
WHERE court_code = :court_code
AND id != :id
LIMIT 1;
```

Cho phép Admin lưu lại mã sân hiện tại mà không bị báo trùng.

Nếu mã sân trùng với một sân khác, trả về HTTP 409 Conflict.

Đồng thời xử lý lỗi vi phạm UNIQUE khi thực hiện UPDATE.

### 8.5. Xử lý hình ảnh khi chỉnh sửa

Kiểm tra cơ chế upload hình ảnh hiện có trong create_court.php và sử dụng thống nhất.

Yêu cầu:

- Nếu Admin không chọn ảnh mới thì giữ nguyên ảnh cũ.
- Nếu Admin chọn ảnh mới thì kiểm tra và upload ảnh mới.
- Chỉ chấp nhận JPG, JPEG, PNG và WEBP.
- Dung lượng tối đa 5 MB hoặc sử dụng giới hạn đã được quy định trong chức năng thêm sân.
- Kiểm tra MIME type và nội dung file thực tế.
- Tạo tên file duy nhất.
- Không cho phép thực thi PHP hoặc script trong thư mục upload.
- Lưu hình ảnh trong backend/uploads/courts/.
- Chỉ lưu đường dẫn ảnh vào MySQL.
- Chỉ xóa ảnh cũ sau khi cập nhật database thành công.
- Chỉ xóa ảnh thuộc thư mục upload của hệ thống, không xóa ảnh mặc định hoặc ảnh đang được dữ liệu khác sử dụng.
- Nếu cập nhật database thất bại, phải dọn dẹp ảnh mới vừa upload và giữ nguyên ảnh cũ.

Không lấy đường dẫn ảnh cũ từ frontend để quyết định file cần xóa. Phải lấy từ database.

### 8.6. Cập nhật dữ liệu vào MySQL

Sử dụng PDO Prepared Statements.

Câu lệnh SQL tham khảo:

```sql
UPDATE courts
SET
    court_code = :court_code,
    court_name = :court_name,
    court_type = :court_type,
    price = :price,
    image = :image,
    description = :description,
    status = :status
WHERE id = :id;
```

Thuộc tính updated_at sẽ tự động cập nhật theo cấu hình MySQL khi dữ liệu thay đổi.

Không coi việc UPDATE không làm thay đổi giá trị nào là lỗi nếu sân vẫn tồn tại.

Sau khi cập nhật thành công, truy vấn lại dữ liệu sân để trả về frontend.

Response thành công:

```json
{
  "success": true,
  "message": "Cập nhật thông tin sân thành công!",
  "data": {
    "id": 1,
    "court_code": "SAN01",
    "court_name": "Sân 01 Cao cấp",
    "court_type": "premium",
    "price": "120000.00",
    "image": null,
    "description": "Sân cầu lông cao cấp",
    "status": "active"
  }
}
```

### 8.7. Kết nối giao diện nút Sửa

Khi Admin nhấn nút "Sửa":

1. Lấy id của sân tương ứng.
2. Gọi API get_court_detail.php để lấy thông tin mới nhất.
3. Mở modal chỉnh sửa sân.
4. Tự động điền dữ liệu hiện tại vào form.
5. Cho phép Admin thay đổi thông tin.
6. Hiển thị hình ảnh hiện tại nếu có.
7. Cho phép chọn ảnh mới.
8. Khi nhấn "Lưu thay đổi", sử dụng FormData và Fetch API để gọi update_court.php.
9. Nếu thành công, đóng modal và cập nhật dòng dữ liệu trong bảng.
10. Nếu thất bại, hiển thị thông báo lỗi và giữ nguyên dữ liệu đã nhập.

Có thể sử dụng lại cấu trúc modal thêm sân hiện tại nếu phù hợp, tránh tạo code trùng lặp.

Không yêu cầu Admin phải nhập lại toàn bộ thông tin từ đầu.

Không sử dụng Local Storage để giả lập việc cập nhật sân.

## 9. API xóa sân cầu lông

### 9.1. Thông tin API

File:

```text
backend/api/delete_court.php
```

Method: DELETE.

URL dự kiến:

```text
http://localhost:9000/badminton-management/backend/api/delete_court.php?id=1
```

Tham số đầu vào: id của sân cần xóa.

### 9.2. Xử lý nghiệp vụ

- Kiểm tra phương thức DELETE.
- Kiểm tra PHP Session.
- Kiểm tra quyền Admin.
- Kiểm tra id hợp lệ.
- Kiểm tra sân có tồn tại trong bảng courts hay không.
- Lấy thông tin hình ảnh của sân trước khi xóa.
- Kiểm tra xem sân có dữ liệu liên quan như lịch đặt sân, hóa đơn hoặc các ràng buộc khóa ngoại hay không.
- Chỉ xóa khi không làm mất dữ liệu nghiệp vụ liên quan.
- Sử dụng PDO Prepared Statements.

Câu lệnh SQL:

```sql
DELETE FROM courts
WHERE id = :id;
```

Nếu sân không tồn tại, trả về HTTP 404.

Nếu sân đang có lịch đặt hoặc dữ liệu lịch sử liên quan, không xóa vĩnh viễn và không xóa dây chuyền dữ liệu.

Trả về HTTP 409 với thông báo:

"Sân đang có dữ liệu liên quan và không thể xóa. Vui lòng chuyển sân sang trạng thái ngừng hoạt động."

Không tự động chuyển trạng thái sân nếu Admin chưa yêu cầu.

Nếu hiện tại chưa có bảng đặt sân thì không tự tạo thêm bảng chỉ để phục vụ việc kiểm tra này.

### 9.3. Xử lý hình ảnh khi xóa sân

Sau khi xóa dữ liệu sân trong MySQL thành công:

- Kiểm tra hình ảnh của sân có tồn tại hay không.
- Chỉ xóa file ảnh do hệ thống upload và thuộc backend/uploads/courts/.
- Không xóa ảnh mặc định hoặc ảnh đang được sân khác sử dụng.
- Không cho phép xóa file bên ngoài thư mục upload.
- Nếu việc xóa file ảnh thất bại, ghi nhận lỗi để xử lý, không báo sai rằng dữ liệu sân trong MySQL chưa bị xóa.

### 9.4. Response thành công

HTTP 200 OK.

```json
{
  "success": true,
  "message": "Xóa sân cầu lông thành công!"
}
```

### 9.5. Kết nối giao diện nút Xóa

Khi Admin nhấn nút "Xóa":

- Lấy id và tên sân tương ứng.
- Hiển thị modal xác nhận xóa.
- Hiển thị tên sân cần xóa.
- Cảnh báo thao tác xóa không thể hoàn tác.
- Có hai nút "Hủy" và "Xác nhận xóa".

Ví dụ nội dung xác nhận:

"Bạn có chắc chắn muốn xóa sân SAN01 - Sân 01 không? Thao tác này không thể hoàn tác."

Nếu Admin nhấn Hủy:

- Đóng modal.
- Không gọi API.
- Không thay đổi dữ liệu.

Nếu Admin xác nhận xóa:

- Gọi API delete_court.php bằng phương thức DELETE.
- Vô hiệu hóa nút xác nhận trong quá trình gửi request.
- Nếu thành công, đóng modal và xóa dòng tương ứng khỏi bảng.
- Cập nhật lại tổng số sân và các chỉ số thống kê liên quan.
- Hiển thị thông báo xóa thành công.
- Nếu thất bại, giữ nguyên dữ liệu trong bảng và hiển thị thông báo lỗi.

Không được xóa dòng dữ liệu trên giao diện trước khi backend xác nhận xóa thành công.

## 10. Đồng bộ danh sách sân cầu lông

Sau khi sửa hoặc xóa sân thành công, phải đồng bộ lại dữ liệu trên giao diện với MySQL.

Nếu dự án đã có API get_courts.php thì sử dụng lại để tải danh sách sân mới nhất.

Đảm bảo các thành phần sau được cập nhật chính xác:

- Danh sách sân cầu lông.
- Tổng số sân.
- Số sân đang hoạt động.
- Số sân đang bảo trì.
- Số sân ngừng hoạt động.
- Kết quả tìm kiếm.
- Bộ lọc trạng thái và loại sân.
- Phân trang nếu có.

Giữ nguyên bộ lọc và từ khóa tìm kiếm hiện tại của Admin nếu phù hợp.

Không sử dụng dữ liệu hardcode để thay thế dữ liệu từ MySQL.

## 11. Quy định về HTML, CSS và JavaScript

Tuân thủ kiến trúc frontend đã thống nhất trước đó.

HTML:

- Cấu trúc giao diện phải được viết trực tiếp trong file HTML.
- Cấu trúc modal xem, sửa và xác nhận xóa phải nằm trong file HTML.
- Có thể sử dụng thẻ template HTML để chứa cấu trúc các dòng dữ liệu động.
- Không để file HTML chỉ chứa div id="app".

CSS:

- Chịu trách nhiệm trang trí nút, modal và các thành phần giao diện.
- Giữ nguyên phong cách thiết kế hiện tại.
- Không viết CSS trong JavaScript.

JavaScript:

- Xử lý sự kiện click và submit.
- Gọi API bằng Fetch API.
- Mở và đóng modal.
- Điền dữ liệu vào form.
- Hiển thị dữ liệu động.
- Xử lý FormData.
- Hiển thị thông báo.
- Cập nhật danh sách sân.

Không sử dụng JavaScript để kết xuất lại toàn bộ trang HTML.

Ưu tiên sử dụng lại file JavaScript hiện có của trang quản lý sân, không tạo file trùng lặp.

Sử dụng textContent hoặc cơ chế an toàn tương đương khi hiển thị dữ liệu từ API để tránh XSS.

## 12. Chuẩn hóa phản hồi API

Tất cả API phải trả về JSON với JSON_UNESCAPED_UNICODE.

Sử dụng định dạng thống nhất:

```json
{
  "success": true,
  "message": "Thông báo xử lý",
  "data": {}
}
```

Các HTTP Status Code cần xử lý:

| HTTP Status | Ý nghĩa                                    |
| ----------- | ------------------------------------------ |
| 200         | Xử lý thành công                           |
| 400         | Dữ liệu đầu vào không hợp lệ               |
| 401         | Chưa đăng nhập                             |
| 403         | Không có quyền thực hiện                   |
| 404         | Không tìm thấy sân                         |
| 405         | Sai phương thức HTTP                       |
| 409         | Trùng mã sân hoặc sân có dữ liệu liên quan |
| 413         | Hình ảnh vượt quá dung lượng               |
| 415         | Định dạng hình ảnh không hợp lệ            |
| 500         | Lỗi hệ thống                               |

Không trả về lỗi SQL, stack trace hoặc thông tin nhạy cảm.

## 13. Kiểm thử bằng Postman

Cập nhật Postman Collection hiện có cho ba API mới.

Trước khi kiểm thử, sử dụng API login.php để đăng nhập bằng tài khoản Admin và giữ cookie PHP Session trong Postman.

### API xem chi tiết

Method: GET.

URL:

```text
http://localhost:9000/badminton-management/backend/api/get_court_detail.php?id=1
```

### API chỉnh sửa

Method: POST.

URL:

```text
http://localhost:9000/badminton-management/backend/api/update_court.php
```

Body: form-data.

| Key         | Type | Value                |
| ----------- | ---- | -------------------- |
| id          | Text | 1                    |
| court_code  | Text | SAN01                |
| court_name  | Text | Sân 01 Cao cấp       |
| court_type  | Text | premium              |
| price       | Text | 120000               |
| image       | File | Không bắt buộc       |
| description | Text | Sân cầu lông cao cấp |
| status      | Text | active               |

### API xóa sân

Method: DELETE.

URL:

```text
http://localhost:9000/badminton-management/backend/api/delete_court.php?id=1
```

Body: none.

Các ID trên chỉ là ví dụ. Khi kiểm thử thực tế, phải sử dụng ID của sân thử nghiệm, không tự ý sửa hoặc xóa sân thật.

## 14. Các trường hợp kiểm thử bắt buộc

- Xem thông tin sân thành công.
- Xem sân không tồn tại.
- Chỉnh sửa sân thành công.
- Chỉnh sửa nhưng giữ nguyên mã sân.
- Chỉnh sửa với mã sân trùng sân khác.
- Chỉnh sửa và giữ nguyên hình ảnh.
- Chỉnh sửa và thay đổi hình ảnh.
- Chỉnh sửa với đơn giá âm.
- Chỉnh sửa với loại sân không hợp lệ.
- Chỉnh sửa với trạng thái không hợp lệ.
- Xóa sân thử nghiệm thành công.
- Xóa sân không tồn tại.
- Xóa sân có dữ liệu liên quan nếu hệ thống đã có dữ liệu đặt sân.
- Hủy thao tác xóa trên giao diện.
- Chưa đăng nhập nhưng gọi API.
- Staff gọi API.
- Customer gọi API.
- Admin gọi API.
- Kiểm tra danh sách sân sau khi tải lại trang.
- Kiểm tra các nút Xem, Sửa, Xóa đối với sân vừa thêm mới.

Không báo cáo kiểm thử thành công nếu chưa thực sự kiểm thử được.

## 15. Quy định bắt buộc

- Chỉ thực hiện ba chức năng xem, sửa và xóa sân cầu lông dành cho Admin cùng các thay đổi giao diện cần thiết.
- Giữ nguyên chức năng thêm sân đã hoàn thành.
- Giữ nguyên chức năng đăng ký, đăng nhập và đăng xuất.
- Giữ nguyên cấu trúc database badminton_management.
- Không tạo thêm bảng MySQL.
- Không thay đổi cấu trúc bảng courts.
- Không tạo thư mục API ngoài backend/api/.
- Mỗi API được viết trong một file PHP riêng biệt.
- Sử dụng PDO Prepared Statements.
- Sử dụng PHP Session hiện tại.
- Không sử dụng framework.
- Không thay đổi thiết kế tổng thể của website.
- Không triển khai thêm các chức năng ngoài phạm vi nhiệm vụ.
- Code rõ ràng, dễ hiểu và có chú thích tiếng Việt ở những phần quan trọng.

## 16. Kết quả cần đạt được

Sau khi hoàn thành, tại trang quản lý sân cầu lông của Admin:

- Không còn dòng chữ "Đã lưu MySQL" trong cột Thao tác.
- Mỗi sân có đầy đủ ba nút Xem, Sửa và Xóa.
- Nút Xem hiển thị dữ liệu thật từ MySQL.
- Nút Sửa cho phép cập nhật thông tin và hình ảnh sân vào MySQL.
- Nút Xóa cho phép xóa sân sau khi Admin xác nhận và đáp ứng điều kiện nghiệp vụ.
- Danh sách sân được cập nhật sau mỗi thao tác thành công.
- Khi tải lại trang, dữ liệu vẫn hiển thị chính xác từ MySQL.

Hãy trực tiếp phân tích, tạo và chỉnh sửa mã nguồn trong dự án để hoàn thành nhiệm vụ.

Sau khi hoàn thành, hãy báo cáo:

- Danh sách file API đã tạo hoặc chỉnh sửa.
- Danh sách file HTML, CSS và JavaScript đã chỉnh sửa.
- Đường dẫn của từng API.
- Cách xử lý xác thực và phân quyền.
- Hướng dẫn kiểm thử bằng Postman.
- Kết quả kiểm thử thực tế.
- Những lỗi hoặc hạn chế còn tồn tại nếu có.

Không chỉ cung cấp code mẫu hoặc hướng dẫn lý thuyết. Hãy trực tiếp triển khai toàn bộ ba chức năng vào dự án.
