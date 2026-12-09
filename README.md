# Hệ thống Tích hợp Thông tin Sinh viên (RIPT1305 - Chủ đề 04)

**Đề tài:** Tích hợp ứng dụng thông qua REST API và cổng thông tin Portal  
**Học phần:** Nhập môn Tích hợp Hệ thống (`RIPT1305-20261-02`) — **Nhóm 01**  
**Mô hình triển khai:** Chạy cục bộ (`localhost`) gồm 3 dịch vụ độc lập giao tiếp qua RESTful API (JSON).

---

## 1. Kiến trúc & Công nghệ sử dụng

| Thành phần            | Thư mục             |  Cổng   | Công nghệ & Cơ sở dữ liệu                                                           |
| :-------------------- | :------------------ | :-----: | :---------------------------------------------------------------------------------- |
| **Student Portal UI** | `portal-ui/`        | `:5173` | React 19, TypeScript, Vite, Ant Design 6, Axios                                     |
| **Academic Service**  | `academic-service/` | `:8000` | Python 3.12+, FastAPI, Psycopg 3, PostgreSQL 17 (`academic_db` trên Docker `:5433`) |
| **Finance Service**   | `finance-service/`  | `:8001` | Node.js, Express, `mysql2`, MySQL 8 (`finance_db` trên `:3306`)                     |

**Nguyên tắc tích hợp:**

- **Độc lập dữ liệu:** `academic_db` và `finance_db` hoàn toàn tách biệt, tuyệt đối không truy vấn chéo DB.
- **Chịu lỗi từng phần (Partial Failure):** Portal gọi song song 2 Backend bằng `Promise.allSettled`. Khi một dịch vụ trả `404`/`400`/`500` hoặc bị tắt (`NETWORK_ERROR` / timeout), thẻ còn lại vẫn hiển thị dữ liệu bình thường.
- **CORS:** Cả 2 Backend cấu hình cho phép origin `http://localhost:5173`.

---

## 2. Cấu trúc Repository

```text
system-integration-group-1/
├── academic-service/          # Backend Đào tạo (FastAPI + PostgreSQL 17, port 8000)
│   ├── docs/
│   ├── main.py
│   ├── requirements.txt
│   ├── docker-compose.yml
│   ├── .env.example
│   └── README.md
├── finance-service/           # Backend Tài chính (Express + MySQL 8, port 8001)
│   ├── src/
│   │   ├── db.js
│   │   └── index.js
│   ├── package.json
│   ├── .env.example
│   └── README.md
├── portal-ui/                 # Frontend Cổng thông tin Portal (React + TS, port 5173)
│   ├── src/
│   │   ├── components/
│   │   ├── constants/
│   │   ├── services/
│   │   ├── types/
│   │   └── App.tsx
│   ├── package.json
│   ├── .env.example
│   └── README.md
├── postman/                   # Bộ Postman Collection kiểm thử
│   ├── academic.postman_collection.json
│   └── finance.postman_collection.json
└── README.md
```

---

## 3. Hợp đồng giao tiếp API (API Contract)

- **Chuẩn giao tiếp:** RESTful API, định dạng JSON (`camelCase`).
- **Validation `studentId`:** Regex `^B\d{2}[A-Z]{4}\d{3}$` (ví dụ: `B24DCCC001`), tự động `.trim().toUpperCase()`. Sai định dạng trả về `400`; đúng định dạng nhưng không có dữ liệu trả về `404`.

### A. Academic Service (`http://localhost:8000`)

1. **`GET /api/students`** — Lấy danh sách toàn bộ sinh viên (`200 OK`, trả về mảng JSON trực tiếp `[ ... ]`).
2. **`GET /api/students/:id`** — Lấy thông tin chi tiết 1 sinh viên (`200 OK`, `400`, `404`):
   ```json
   {
     "studentId": "B24DCCC001",
     "fullName": "Nguyễn Văn An",
     "className": "D24CQCC01-B",
     "major": "Công nghệ Thông tin",
     "status": "DANG_HOC"
   }
   ```

   - `status`: `"DANG_HOC"` | `"BAO_LUU"` | `"DA_TOT_NGHIEP"`

### B. Finance Service (`http://localhost:8001`)

3. **`GET /api/tuition/:studentId`** — Lấy thông tin học phí của 1 sinh viên (`200 OK`, `400`, `404`):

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

   - `paymentStatus`: `"CHUA_HOAN_THANH"` | `"DA_HOAN_THANH"`

4. **`POST /api/tuition/pay`** — Đóng học phí (`200 OK`, `400`, `404`):
   - **Request Body:**
     ```json
     {
       "studentId": "B24DCCC001",
       "amount": 5000000
     }
     ```
   - Trả về `400` nếu `studentId` sai định dạng, `amount <= 0`, đã hoàn thành học phí hoặc đóng vượt `remainingDebt`. Trả về `404` nếu chưa có hồ sơ học phí.

### C. Định dạng lỗi & Dữ liệu mẫu (Seed Data)

- **Format lỗi chung (`400` / `404`):**
  ```json
  {
    "statusCode": 404,
    "message": "Khong tim thay du lieu sinh vien"
  }
  ```
- **Seed Data (Idempotent — chỉ nạp khi bảng trống):**
  - `academic_db`: 15 sinh viên từ `B24DCCC001` đến `B24DCCC015`.
  - `finance_db`: 14 bản ghi từ `B24DCCC001` đến `B24DCCC014` (**cố tình bỏ trống `B24DCCC015`** để kiểm thử tình huống lệch dữ liệu giữa hai dịch vụ).

---

## 4. Phân công thực hiện

| Thành viên                           | Mã sinh viên | Phụ trách                                                                                                      |
| :----------------------------------- | :----------: | :------------------------------------------------------------------------------------------------------------- |
| **Nguyễn Cao Quảng** _(Nhóm trưởng)_ | `B24DCCC237` | Thiết kế kiến trúc & API Contract, quản lý mã nguồn, xây dựng `portal-ui`, kiểm thử Postman & tổng hợp báo cáo |
| **Phạm Nam Khánh**                   | `B24DCCC162` | Xây dựng `academic-service` (FastAPI) và cơ sở dữ liệu `academic_db` (PostgreSQL 17)                           |
| **Dương Quang Thành**                | `B24DCCC250` | Xây dựng `finance-service` (Express) và cơ sở dữ liệu `finance_db` (MySQL 8)                                   |

---

## 5. Hướng dẫn cài đặt và chạy Demo

**Yêu cầu môi trường:** Docker Desktop (chạy PostgreSQL 17 và MySQL 8), Python 3.12+, Node.js 18+ (có `npm` và `pnpm`).

### Bước 1: Clone mã nguồn

```powershell
git clone https://github.com/quang01112006/system-integration-group-1.git
cd system-integration-group-1
```

### Bước 2: Khởi chạy PostgreSQL và Academic Service (`:8000`) — Terminal 1

```powershell
cd academic-service
Copy-Item .env.example .env
docker compose up -d --wait
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

### Bước 3: Khởi chạy MySQL và Finance Service (`:8001`) — Terminal 2

_(Nếu máy chưa có MySQL ở cổng `:3306`, chạy lệnh Docker dưới đây trước; nếu đã có MySQL local thì bỏ qua lệnh `docker run` và chỉnh `.env` theo tài khoản MySQL trên máy)._

```powershell
docker run -d --name si-mysql -p 3306:3306 -e MYSQL_ROOT_PASSWORD=root -v si-mysql-data:/var/lib/mysql mysql:8
cd finance-service
Copy-Item .env.example .env
npm install
npm run dev
```

### Bước 4: Khởi chạy Portal UI (`:5173`) — Terminal 3

```powershell
cd portal-ui
Copy-Item .env.example .env
pnpm install
pnpm dev
```

Truy cập **http://localhost:5173** trên trình duyệt để sử dụng Portal, hoặc import 2 file trong thư mục `postman/` vào Postman để chạy bộ kiểm thử API.
