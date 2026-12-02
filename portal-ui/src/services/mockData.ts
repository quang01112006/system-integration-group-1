import type { Student, Tuition } from '../types/portal';

const SAMPLE_NAMES = [
  'Nguyễn Văn An',
  'Trần Thị Bình',
  'Lê Hoàng Cường',
  'Phạm Minh Dũng',
  'Hoàng Thị Hạnh',
  'Vũ Quốc Hùng',
  'Đặng Thu Hương',
  'Bùi Quang Khải',
  'Đỗ Thị Lan',
  'Ngô Đức Minh',
  'Dương Ngọc Nam',
  'Lý Thị Oanh',
  'Phan Tuấn Phong',
  'Trịnh Thanh Quân',
  'Nguyễn Văn Oánh',
];

export const MOCK_STUDENTS: Student[] = SAMPLE_NAMES.map((fullName, index) => {
  const num = String(index + 1).padStart(3, '0');
  const statuses = ['DANG_HOC', 'DANG_HOC', 'DANG_HOC', 'BAO_LUU', 'DA_TOT_NGHIEP'] as const;
  return {
    studentId: `B24DCCC${num}`,
    fullName,
    className: `D24CQCC0${(index % 3) + 1}-B`,
    major: index % 2 === 0 ? 'Công nghệ thông tin' : 'An toàn thông tin',
    status: statuses[index % statuses.length],
  };
});

// Cố tình bỏ trống B24DCCC015 (chỉ tạo 14 bản ghi) để test lệch dữ liệu
export const MOCK_TUITIONS: Tuition[] = Array.from({ length: 14 }, (_, index) => {
  const num = String(index + 1).padStart(3, '0');
  const totalFee = 15000000;
  // B24DCCC001 còn nợ 5tr (khớp ví dụ README), các SV sau chia đều đã đóng / còn nợ / chưa đóng
  const paidAmount =
    index === 0
      ? 10000000
      : index % 3 === 1
        ? 15000000
        : index % 3 === 2
          ? 5000000
          : 0;
  const remainingDebt = totalFee - paidAmount;

  return {
    studentId: `B24DCCC${num}`,
    semester: '2026-1',
    totalFee,
    paidAmount,
    remainingDebt,
    paymentStatus: remainingDebt === 0 ? 'DA_HOAN_THANH' : 'CHUA_HOAN_THANH',
  };
});
