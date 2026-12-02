# Portal UI (Frontend - Port 5173)

Giao diện cổng thông tin sinh viên (Vite + React + TypeScript + Ant Design), tích hợp đồng thời **Academic Service** (`:8000`) và **Finance Service** (`:8001`).

## 1. Cấu hình môi trường

Tạo file `.env` từ file mẫu:

```bash
cp .env.example .env
```

Nội dung `.env`:
```env
VITE_ACADEMIC_API_URL=http://localhost:8000
VITE_FINANCE_API_URL=http://localhost:8001
```

*(Tùy chọn: thêm `VITE_USE_MOCK=true` vào `.env` nếu muốn chạy thử giao diện bằng dữ liệu giả lập khi chưa bật 2 Backend).*

## 2. Cài đặt & Khởi chạy

```bash
pnpm install
pnpm dev
```

*(Có thể thay `pnpm` bằng `npm` nếu máy chưa cài `pnpm`).*

Truy cập giao diện tại: `http://localhost:5173`
