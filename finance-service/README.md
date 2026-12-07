# Finance Service (Port 8001)

Dịch vụ quản lý và thanh toán học phí thuộc đồ án Nhập môn Tích hợp Hệ thống (Nhóm 1), sử dụng **Node.js + Express** và **MySQL** (`finance_db`).

## 1. Chuẩn bị Database (MySQL tại cổng `3306`)

* **Cách 1 (Đã cài sẵn MySQL / XAMPP / Laragon):** Bật dịch vụ MySQL chạy tại `localhost:3306`.
* **Cách 2 (Dùng Docker Desktop):** Chạy lệnh sau để tạo container MySQL 8:
  ```powershell
  docker run -d --name si-mysql -p 3306:3306 -e MYSQL_ROOT_PASSWORD=root -v si-mysql-data:/var/lib/mysql mysql:8
  ```
  *(Những lần sau chỉ cần chạy `docker start si-mysql` hoặc bật trên Docker Desktop).*

## 2. Cấu hình môi trường

```powershell
cd finance-service
Copy-Item .env.example .env
```

*(Trên macOS/Linux/Git Bash dùng `cp .env.example .env`. Chỉnh lại `DB_USER`, `DB_PASSWORD`, `DB_PORT` trong `.env` nếu MySQL trên máy bạn dùng tài khoản khác mặc định `root`/`root`).*

## 3. Cài đặt & Khởi chạy

```powershell
npm install
npm run dev
```

Dịch vụ sẽ lắng nghe tại: `http://localhost:8001`.  
Khi khởi động, hệ thống tự động tạo database `finance_db`, bảng `tuitions` và chỉ nạp 14 bản ghi mẫu (`B24DCCC001`–`B24DCCC014`, cố tình bỏ trống `B24DCCC015`) khi bảng đang trống.
