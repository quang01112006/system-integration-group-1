export type StudentStatus = 'DANG_HOC' | 'BAO_LUU' | 'DA_TOT_NGHIEP';

export type PaymentStatus = 'CHUA_HOAN_THANH' | 'DA_HOAN_THANH';

export interface Student {
  studentId: string;
  fullName: string;
  className: string;
  major: string;
  status: StudentStatus;
}

export interface Tuition {
  studentId: string;
  semester: string;
  totalFee: number;
  paidAmount: number;
  remainingDebt: number;
  paymentStatus: PaymentStatus;
}

export interface PayTuitionRequest {
  studentId: string;
  amount: number;
}

export interface ApiErrorPayload {
  statusCode?: number;
  message?: string | string[];
}

export type ServiceCallStatus =
  | 'idle'
  | 'success'
  | 'bad_request'
  | 'not_found'
  | 'unavailable'
  | 'error';

export interface ServiceResult<T> {
  status: ServiceCallStatus;
  data?: T;
  httpStatus?: number;
  errorMessage?: string;
}
