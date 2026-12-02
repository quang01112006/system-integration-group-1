import type { PaymentStatus, StudentStatus } from '../types/portal';

export const STUDENT_STATUS_MAP: Record<
  StudentStatus,
  { label: string; color: string }
> = {
  DANG_HOC: { label: 'Đang học', color: 'green' },
  BAO_LUU: { label: 'Bảo lưu', color: 'gold' },
  DA_TOT_NGHIEP: { label: 'Đã tốt nghiệp', color: 'default' },
};

export const PAYMENT_STATUS_MAP: Record<
  PaymentStatus,
  { label: string; color: string }
> = {
  CHUA_HOAN_THANH: { label: 'Chưa hoàn thành', color: 'red' },
  DA_HOAN_THANH: { label: 'Đã hoàn thành', color: 'green' },
};

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
  }).format(value);
}
