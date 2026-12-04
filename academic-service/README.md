# Academic Service

Backend thông tin sinh viên do Khánh phụ trách, chạy local tại
`http://localhost:8000`. Portal gọi REST API để lấy dữ liệu từ PostgreSQL độc lập
của Academic. Service chỉ có hai endpoint nghiệp vụ đọc dữ liệu sinh viên.

## Công nghệ và cấu trúc

Python **3.12**, FastAPI, Uvicorn, Psycopg 3 (SQL trực tiếp), python-dotenv;
PostgreSQL **17** và pgAdmin **4 phiên bản 9** chạy bằng Docker Compose.
Python chạy trên máy local, không chạy trong container. Quản lý Python bằng pip và venv.

```text
academic-service/
├── main.py              # Kết nối DB, tạo bảng, seed, API, validation và CORS
├── requirements.txt
├── docker-compose.yml   # Chỉ PostgreSQL và pgAdmin
├── .env.example
├── README.md
└── docs/                # Đề bài, Kickoff và collection tài liệu Postman
```

## 1. Tạo cấu hình

Cài Python 3.12 và Docker có Compose (Windows có thể dùng Docker Desktop với
WSL integration). Mở terminal tại thư mục repository, rồi:

```bash
cd academic-service
```

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

WSL/Bash:

```bash
cp .env.example .env
```

Nếu đã có `.env`, giữ cấu hình hiện tại, không sao chép đè. Giá trị mẫu:

```dotenv
POSTGRES_DB=academic_db
POSTGRES_USER=academic
POSTGRES_PASSWORD=123456
POSTGRES_PORT=5433

PGADMIN_DEFAULT_EMAIL=admin@admin.com
PGADMIN_DEFAULT_PASSWORD=123456
PGADMIN_PORT=5051
```

Docker Compose và Python cùng đọc `.env` trong `academic-service`.
Không đặt các biến cùng tên với giá trị khác trong terminal vì biến môi trường
có thể được ưu tiên hơn `.env`. Không commit `.env` và `.venv`.
Tài khoản đơn giản ở đây phục vụ demo local.

## 2. Chạy PostgreSQL và pgAdmin

```bash
docker compose up -d --wait
docker compose ps
```

PostgreSQL được mở tại `localhost:5433`, pgAdmin tại `http://localhost:5051`
theo cấu hình mẫu. Hai dịch vụ dùng named volume để lưu dữ liệu qua các lần
dừng và khởi động lại. Compose đợi PostgreSQL sẵn sàng trước khi chạy pgAdmin.

## 3. Tạo môi trường Python và chạy backend

Thực hiện trong `academic-service`.

Windows PowerShell:

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

Nếu PowerShell chặn script kích hoạt, có thể dùng trực tiếp Python của venv:

```powershell
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

WSL/Bash:

```bash
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

Tạo venv riêng cho Windows hoặc WSL, không dùng chung venv giữa hai môi trường.
Nếu WSL chưa có Python 3.12 hoặc hỗ trợ venv, cài chúng trước bước này.

Swagger UI: `http://localhost:8000/docs`.

Khi khởi động, lifespan tạo duy nhất bảng `students` nếu chưa có và chỉ nạp
15 sinh viên khi bảng trống. Dữ liệu mẫu khớp `portal-ui/src/services/mockData.ts`,
có đủ ba trạng thái `DANG_HOC`, `BAO_LUU`, `DA_TOT_NGHIEP`.
Nếu bảng đã có bất kỳ bản ghi nào, service giữ nguyên toàn bộ dữ liệu.
Kết nối và cursor được đóng sau mỗi thao tác; các thay đổi khởi tạo được commit
trong cùng một transaction. Nếu kết nối DB thất bại, backend không khởi động;
kiểm tra Docker và `.env` rồi chạy lại.

## 4. Sử dụng pgAdmin

Mở `http://localhost:5051`, đăng nhập bằng `PGADMIN_DEFAULT_EMAIL` và
`PGADMIN_DEFAULT_PASSWORD` trong `.env` (mẫu: `admin@admin.com` / `123456`).

Chọn **Add New Server**:

| Mục | Giá trị theo cấu hình mẫu |
| --- | --- |
| General → Name | Academic |
| Connection → Host name/address | `postgres` |
| Connection → Port | `5432` |
| Connection → Maintenance database | `academic_db` (`POSTGRES_DB`) |
| Connection → Username | `academic` (`POSTGRES_USER`) |
| Connection → Password | Giá trị `POSTGRES_PASSWORD` |

pgAdmin chạy trong mạng Docker nên dùng hostname `postgres` và port nội bộ
`5432`. Python chạy trên máy local nên dùng `localhost` và `POSTGRES_PORT`.
Mở **Databases → academic_db → Schemas → public → Tables → students** để xem dữ liệu.

## 5. API và kiểm thử

| Request | Kết quả mong đợi trên database vừa khởi tạo |
| --- | --- |
| `GET /api/students` | `200`, mảng trực tiếp đủ 15 sinh viên, mã tăng dần |
| `GET /api/students/B24DCCC001` | `200`, thông tin sinh viên |
| `GET /api/students/b24dccc001` | `200`, chuẩn hóa thành chữ hoa |
| `GET /api/students/%20B24DCCC001%20` | `200`, bỏ khoảng trắng hai đầu |
| `GET /api/students/abc123` | `400`, lỗi định dạng |
| `GET /api/students/B24DCCC999` | `404`, không tìm thấy |
| `GET /api/students/B24DCCC015` | `200`, sinh viên dùng kiểm thử lệch dữ liệu với Finance |

Mỗi object sinh viên có đúng năm trường kiểu string: `studentId`, `fullName`,
`className`, `major`, `status`. SQL dùng alias để đổi snake_case thành camelCase.
Không bọc danh sách trong `data` hoặc `result`.

Mã được `.strip().upper()` trước khi kiểm tra regex `^B\d{2}[A-Z]{4}\d{3}$`.
Lỗi định dạng trả chính xác:

```json
{"statusCode": 400, "message": "Ma sinh vien khong hop le"}
```

Không tìm thấy trả chính xác:

```json
{"statusCode": 404, "message": "Khong tim thay du lieu sinh vien"}
```

Có thể chạy từng request trong Swagger hoặc import
`postman/academic.postman_collection.json` từ repository vào Postman.

### Tài liệu Postman online

Import [docs/academic.postman_collection.json](docs/academic.postman_collection.json)
để có collection **Academic Service — Tài liệu API (Khánh)**. Bản này có mô tả
tiếng Việt, hai request và 7 response example lấy từ API local thực tế.
Trong **Variables**, `baseUrl` mặc định là `http://localhost:8000`, `studentId`
mặc định là `B24DCCC001`. Mở các **Examples** để xem kết quả đã lưu; chọn **Try**
để gửi lại request của một example khi backend đang chạy.

Để tạo link `documenter.getpostman.com`, chọn collection → **Overview → View
complete documentation → Publish docs → Postman**, xem trước rồi chọn **Publish**.
Thực hiện bước này trong tài khoản Postman có quyền sửa collection.
[Hướng dẫn xuất bản của Postman](https://learning.postman.com/docs/publishing-your-api/publishing-your-docs).
Trang tài liệu được công khai; API vẫn chạy tại `localhost:8000` trên máy người
gửi request. Khi dùng Postman web để gọi localhost, chọn Desktop Agent.

### Gọi API bằng curl

Trên PowerShell, dùng `curl.exe`:

```bash
curl -i http://localhost:8000/api/students
curl -i http://localhost:8000/api/students/B24DCCC001
curl -i http://localhost:8000/api/students/b24dccc001
curl -i 'http://localhost:8000/api/students/%20B24DCCC001%20'
curl -i http://localhost:8000/api/students/abc123
curl -i http://localhost:8000/api/students/B24DCCC999
curl -i http://localhost:8000/api/students/B24DCCC015
```

Kiểm tra CORS trên cả response thành công và lỗi:

```bash
curl -i -H 'Origin: http://localhost:5173' http://localhost:8000/api/students/B24DCCC001
curl -i -H 'Origin: http://localhost:5173' http://localhost:8000/api/students/abc123
curl -i -H 'Origin: http://localhost:5173' http://localhost:8000/api/students/B24DCCC999
curl -i -X OPTIONS -H 'Origin: http://localhost:5173' -H 'Access-Control-Request-Method: GET' http://localhost:8000/api/students
```

Các response trên phải có `Access-Control-Allow-Origin: http://localhost:5173`.
CORSMiddleware bọc ngoài FastAPI để response lỗi cũng có CORS.

Để kiểm tra không seed đè: sửa tên một sinh viên bằng pgAdmin, dừng Uvicorn bằng
`Ctrl+C`, chạy lại cùng lệnh và kiểm tra tên đã sửa vẫn giữ nguyên, số lượng
vẫn là 15. Có thể chạy `docker compose restart postgres` rồi gọi lại API để
kiểm tra dữ liệu được lưu bền vững. Khôi phục tên sau khi thử nghiệm.

Khi ghép Portal, kiểm tra cấu hình của Portal có
`VITE_ACADEMIC_API_URL=http://localhost:8000` và `VITE_USE_MOCK=false`, rồi mở
`http://localhost:5173`. Mã `B24DCCC015` có dữ liệu Academic nhưng theo hợp đồng
không có hồ sơ Finance. Tắt Academic để nhóm kiểm tra Portal vẫn xử lý phần
Finance độc lập. Academic không truy cập database Finance.

## 6. Dừng dịch vụ và xử lý cấu hình

Dừng backend bằng `Ctrl+C`, thoát venv bằng `deactivate` nếu đã kích hoạt.
Dừng và gỡ container bằng:

```bash
docker compose down
```

Lệnh trên giữ nguyên volumes. Không thêm `-v` nếu muốn giữ dữ liệu.

Nếu trùng cổng PostgreSQL hoặc pgAdmin, sửa `POSTGRES_PORT` hoặc `PGADMIN_PORT`
trong `.env`, chạy lại `docker compose up -d --wait`, rồi khởi động lại Uvicorn.
Không đổi port nội bộ PostgreSQL `5432`. Giữ port API `8000` đúng hợp đồng nhóm;
nếu cổng này bận, dừng đúng tiến trình đang chiếm cổng trước khi chạy backend.
Hiện Finance chưa có cấu hình DB trong repository; khi ghép cần tránh dùng
trùng hai cổng host đã chọn cho Academic.

Kiểm tra cổng trên Windows PowerShell:

```powershell
Get-NetTCPConnection -State Listen -LocalPort 5433,5051,8000
```

Kiểm tra trên WSL:

```bash
ss -ltnp
```

Khi đổi mật khẩu PostgreSQL, Python và Compose cùng đọc giá trị mới từ `.env`.
Tuy nhiên, `POSTGRES_PASSWORD` chỉ thiết lập mật khẩu khi volume PostgreSQL
được tạo lần đầu. Nếu giữ volume cũ, đổi mật khẩu role `academic` trong pgAdmin
(Login/Group Roles → academic → Properties → Definition), đồng thời cập nhật
`.env`, mật khẩu kết nối đã lưu trong pgAdmin và khởi động lại backend.
Tương tự, `POSTGRES_DB` và `POSTGRES_USER` là cấu hình khởi tạo, không tự đổi tên
database/role đã tồn tại. Với pgAdmin đã có volume, đổi mật khẩu đăng nhập trong
giao diện pgAdmin; sửa biến mặc định không đổi tài khoản đã được lưu.

Xem lỗi container bằng `docker compose logs postgres pgadmin`. Nếu Docker chưa
chạy hoặc WSL không thấy daemon, mở Docker Desktop và bật WSL integration trước
khi chạy lại Compose.

## Luồng dữ liệu

Portal gửi GET → FastAPI chuẩn hóa và kiểm tra mã → Psycopg truy vấn PostgreSQL
bằng tham số `%s` → SQL alias trả dictionary có tên trường camelCase → FastAPI
trả JSON → Portal hiển thị. Academic và Finance trao đổi với Portal qua API,
mỗi dịch vụ quản lý nguồn dữ liệu riêng.
