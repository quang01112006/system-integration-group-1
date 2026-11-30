# Hệ thống Tích hợp Thông tin Sinh viên (RIPT1305 - Chủ đề 04)

**Đề tài:** Tích hợp ứng dụng thông qua REST API và cổng thông tin Portal  
**Mô hình triển khai:** Chạy cục bộ (`localhost`) trên 1 máy duy nhất khi demo, gồm 3 dịch vụ độc lập.

---

## 1. Nguyên tắc "Mở công nghệ — Chốt giao tiếp"

* **Tự do chọn công nghệ bên trong:** Thành viên được tự do chọn ngôn ngữ, framework (NestJS, Express, FastAPI, Spring Boot, React, Vue, HTML/JS...) và cách lưu trữ dữ liệu (MongoDB, PostgreSQL, MySQL, SQLite, JSON/In-memory...) phù hợp nhất với mình.
* **Chốt cứng phần giao tiếp bên ngoài (để ghép không lỗi):**
  1. **Đúng Port quy định:** `academic-service` (`8000`), `finance-service` (`8001`), `portal-ui` (`5173`).
  2. **Đúng API Contract:** URL, HTTP Method, JSON (`camelCase`) và mã lỗi (`200`, `400`, `404`) phải khớp 100% mục 3 bên dưới.
  3. **Bật CORS:** Cả 2 Backend bắt buộc bật CORS để Portal (`http://localhost:5173`) gọi sang không bị trình duyệt chặn.
  4. **Dữ liệu độc lập:** `academic-service` và `finance-service` dùng 2 nguồn dữ liệu tách biệt hoàn toàn — **tuyệt đối không truy cập chéo DB của nhau**.
  5. **Tự đóng gói cách chạy:** Vì mỗi người có thể dùng công nghệ khác nhau, mỗi thư mục con **phải có `README.md` (hoặc ghi rõ lệnh cài & chạy)** và `.env.example` (nếu dùng biến môi trường) để thành viên khác pull về chạy lên được ngay.

---

## 2. Cấu trúc Repository & Quy tắc Git

```text
system-integration-group-1/
├── academic-service/     # Backend 1 - Port 8000
├── finance-service/      # Backend 2 - Port 8001
├── portal-ui/            # Frontend Portal - Port 5173
├── postman/              # File export Postman Collection (.json)
├── docs/                 # Sơ đồ, báo cáo, bằng chứng kiểm thử
├── .gitignore
└── README.md
```

### Quy tắc Git cho thành viên
1. **Clone repo & tạo nhánh riêng:**
   ```bash
   git clone https://github.com/quang01112006/system-integration-group-1.git
   cd system-integration-group-1
   git checkout -b feat/academic   # hoặc feat/finance, feat/portal
   ```
2. **`cd` vào đúng thư mục của mình để khởi tạo & code:**
   * Chỉ thao tác và commit code trong đúng thư mục được phân công (`academic-service/`, `finance-service/`, hoặc `portal-ui/`).
   * Khi khởi tạo project mới bên trong thư mục con, xóa file `.gitkeep` và **kiểm tra nếu có thư mục `.git` ẩn bên trong thư mục con thì xóa đi** trước khi push lên repo chung (tránh lỗi Git Submodule):
     * PowerShell: `Remove-Item -Recurse -Force .git -ErrorAction SilentlyContinue`
     * Git Bash: `rm -rf .git`
3. **Không commit** thư mục thư viện/build (`node_modules/`, `dist/`, `venv/`, `target/`, `.env`). Tạo file `.env.example` mẫu nếu service có dùng biến môi trường.

---

## 3. Hợp đồng giao tiếp API (API Contract)

* **Chuẩn giao tiếp:** RESTful API, định dạng JSON, đặt tên trường theo kiểu `camelCase`.
* **Validation `studentId`:** Hợp lệ theo Regex **`^B\d{2}[A-Z]{4}\d{3}$`** (ví dụ: `B24DCCC001`). Cả FE và BE tự động `.trim().toUpperCase()` trước khi kiểm tra (gõ `b24dccc001` vẫn nhận bình thường). Sai định dạng trả về `400`; đúng định dạng nhưng không có dữ liệu trả về `404`.

### A. Academic Service (`http://localhost:8000`)

1. **`GET /api/students`** — Lấy danh sách toàn bộ sinh viên (`200 OK`)
   * Trả về **mảng JSON trực tiếp** `[ { ... }, { ... } ]` (không bọc trong `{ data: [...] }`).
2. **`GET /api/students/:id`** — Lấy thông tin chi tiết 1 sinh viên (`200 OK`)
   ```json
   {
     "studentId": "B24DCCC001",
     "fullName": "Nguyen Van A",
     "className": "D24CQCC01-B",
     "major": "Cong nghe thong tin",
     "status": "DANG_HOC"
   }
   ```
   * Giá trị `status`: `"DANG_HOC"` | `"BAO_LUU"` | `"DA_TOT_NGHIEP"`

### B. Finance Service (`http://localhost:8001`)

3. **`GET /api/tuition/:studentId`** — Lấy thông tin học phí của 1 sinh viên (`200 OK`)
   ```json
   {
     "studentId": "B24DCCC001",
     "semester": "2026-1",
     "totalFee": 15000000,
     "paidAmount": 10000000,
     "remainingDebt": 5000000,
     "paymentStatus": "CHUA_HOAN_THANH"
   }
   ```
   * Giá trị `paymentStatus`: `"CHUA_HOAN_THANH"` | `"DA_HOAN_THANH"`

4. **`POST /api/tuition/pay`** — Đóng học phí (`200 OK`)
   * Cấu hình response trả về mã **`200 OK`** (lưu ý nếu dùng NestJS `@Post()` mặc định trả `201`, cần thêm `@HttpCode(200)`).
   * **Request Body:**
     ```json
     {
       "studentId": "B24DCCC001",
       "amount": 5000000
     }
     ```
   * **Validate & Mã lỗi:**
     * `studentId` sai định dạng $\rightarrow$ **`400 Bad Request`**.
     * `studentId` đúng định dạng nhưng chưa có hồ sơ học phí (vd `B24DCCC015`, `B24DCCC999`) $\rightarrow$ **`404 Not Found`**.
     * `amount <= 0`, không phải số, đã đóng đủ (`remainingDebt === 0`), hoặc đóng vượt nợ (`amount > remainingDebt`) $\rightarrow$ **`400 Bad Request`**.
   * **Cập nhật khi hợp lệ:** Cộng `amount` vào `paidAmount`, trừ `remainingDebt`; nếu `remainingDebt === 0` thì đổi `paymentStatus` thành `"DA_HOAN_THANH"`.
   * **Response (`200 OK`):** Trả về object học phí đã cập nhật (cùng cấu trúc với `GET /api/tuition/:studentId`).

### C. Quy ước Mã lỗi & Dữ liệu mẫu dùng chung

* **Format trả lỗi chung của cả 2 Backend (`400 Bad Request` / `404 Not Found`):**
  ```json
  {
    "statusCode": 404,
    "message": "Khong tim thay du lieu sinh vien"
  }
  ```
* **Dữ liệu giả lập (Seed Data):**
  * `academic-service`: Có sẵn **15 sinh viên** từ `B24DCCC001` đến `B24DCCC015`.
  * `finance-service`: Có sẵn **14 bản ghi học phí** từ `B24DCCC001` đến `B24DCCC014` (**cố tình bỏ trống `B24DCCC015`** bên Finance để test kịch bản lệch dữ liệu: `200` ở Academic nhưng `404` ở Finance).
  * **Seed an toàn:** Chỉ nạp dữ liệu mẫu nếu DB/collection đang trống (không ghi đè làm mất dữ liệu thanh toán khi restart service).

---

## 4. Phân công công việc Kỹ thuật (Giai đoạn 1 — Code & Demo)

| Hạng mục | Thành phần & Port | Chi tiết đầu việc kỹ thuật | Người phụ trách |
| :--- | :--- | :--- | :---: |
| **1. Academic API** | `academic-service/`<br>(`localhost:8000`) | • Khởi tạo project độc lập (tự chọn stack/DB), bật CORS, fix cứng port `8000`.<br>• Tạo data mẫu 15 SV (`B24DCCC001` – `B24DCCC015`).<br>• Viết 2 API `GET /api/students` và `GET /api/students/:id`.<br>• Bắt lỗi định dạng (`400`) và không tìm thấy (`404`).<br>• Ghi rõ lệnh cài & chạy vào `academic-service/README.md`. | *(Điền tên)* |
| **2. Finance API** | `finance-service/`<br>(`localhost:8001`) | • Khởi tạo project độc lập (tự chọn stack/DB), bật CORS, fix cứng port `8001`.<br>• Tạo data học phí tách biệt cho 14 SV (`B24DCCC001` – `B24DCCC014`).<br>• Viết 2 API `GET /api/tuition/:studentId` và `POST /api/tuition/pay`.<br>• Bắt lỗi số tiền/hết nợ/mã SV (`400`) và không tìm thấy (`404`).<br>• Ghi rõ lệnh cài & chạy vào `finance-service/README.md`. | *(Điền tên)* |
| **3. Portal UI & Kiểm thử** | `portal-ui/`<br>(`localhost:5173`) | • Dựng giao diện web (tự chọn framework/thư viện) tra cứu theo mã SV + nút đóng học phí (nên cấu hình URL 2 API qua `.env`).<br>• Gọi 2 API độc lập nhau (dùng `fetch`, `axios`... tùy chọn), đặt timeout khoảng 3 giây để UI không bị treo khi 1 backend không phản hồi.<br>• Xử lý lỗi từng phần mượt mà: khi 1 BE trả `404` hoặc tắt/timeout, dữ liệu từ BE còn lại vẫn hiển thị bình thường.<br>• Tạo bộ test Postman Collection lưu vào `postman/` đủ các case (`200`, `400`, `404`, tắt 1 service/timeout).<br>• Ghi rõ lệnh cài & chạy vào `portal-ui/README.md`. | *(Điền tên)* |

---

## 5. Hướng dẫn chạy lại Demo (Tổng hợp)

Khi chạy toàn hệ thống trên 1 máy, mở **3 Terminal riêng biệt** và làm theo `README.md` bên trong từng thư mục:

1. **Terminal 1:** `cd academic-service` $\rightarrow$ bật DB (nếu có) & chạy server tại `http://localhost:8000`
2. **Terminal 2:** `cd finance-service` $\rightarrow$ bật DB (nếu có) & chạy server tại `http://localhost:8001`
3. **Terminal 3:** `cd portal-ui` $\rightarrow$ chạy web tại `http://localhost:5173`
