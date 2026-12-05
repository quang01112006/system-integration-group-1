import axios, { AxiosError } from 'axios';
import type {
  ApiErrorPayload,
  PayTuitionRequest,
  ServiceResult,
  Student,
  Tuition,
} from '../types/portal';
import { MOCK_STUDENTS, MOCK_TUITIONS } from './mockData';

export const STUDENT_ID_REGEX = /^B\d{2}[A-Z]{4}\d{3}$/;

export function normalizeStudentId(raw: string): string {
  return raw.trim().toUpperCase();
}

export function isValidStudentId(studentId: string): boolean {
  return STUDENT_ID_REGEX.test(normalizeStudentId(studentId));
}

const ACADEMIC_API_URL =
  import.meta.env.VITE_ACADEMIC_API_URL || 'http://localhost:8000';
const FINANCE_API_URL =
  import.meta.env.VITE_FINANCE_API_URL || 'http://localhost:8001';

export const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

const academicClient = axios.create({
  baseURL: ACADEMIC_API_URL,
  timeout: 5000,
});

const financeClient = axios.create({
  baseURL: FINANCE_API_URL,
  timeout: 5000,
});

function extractErrorMessage(payload?: ApiErrorPayload): string | undefined {
  if (!payload?.message) return undefined;
  return Array.isArray(payload.message)
    ? payload.message.join(', ')
    : payload.message;
}

function mapAxiosError<T>(err: unknown, serviceName: string): ServiceResult<T> {
  if (!axios.isAxiosError(err)) {
    return {
      status: 'error',
      errorMessage: `Lỗi không xác định từ ${serviceName}.`,
    };
  }

  const axiosErr = err as AxiosError<ApiErrorPayload>;

  if (axiosErr.code === 'ECONNABORTED') {
    return {
      status: 'unavailable',
      errorMessage:
        'Hệ thống tạm thời gián đoạn hoặc vượt quá thời gian chờ (5s). Vui lòng thử lại sau.',
    };
  }

  if (!axiosErr.response) {
    return {
      status: 'unavailable',
      errorMessage:
        'Hệ thống tạm thời gián đoạn hoặc không thể kết nối. Vui lòng thử lại sau.',
    };
  }

  const httpStatus = axiosErr.response.status;
  const serverMessage = extractErrorMessage(axiosErr.response.data);

  if (httpStatus === 400) {
    return {
      status: 'bad_request',
      httpStatus,
      errorMessage: serverMessage || 'Dữ liệu đầu vào không hợp lệ (400).',
    };
  }

  if (httpStatus === 404) {
    return {
      status: 'not_found',
      httpStatus,
      errorMessage: serverMessage || `Không tìm thấy dữ liệu tại ${serviceName} (404).`,
    };
  }

  return {
    status: 'error',
    httpStatus,
    errorMessage:
      serverMessage || 'Không thể xử lý yêu cầu vào lúc này. Vui lòng thử lại sau.',
  };
}

export async function fetchStudentsList(): Promise<Student[] | null> {
  if (USE_MOCK) {
    return MOCK_STUDENTS;
  }
  try {
    const res = await academicClient.get<Student[]>('/api/students', {
      timeout: 8000,
    });
    return Array.isArray(res.data) ? res.data : [];
  } catch {
    return null;
  }
}

export async function fetchStudentById(
  rawId: string,
): Promise<ServiceResult<Student>> {
  const studentId = normalizeStudentId(rawId);

  if (USE_MOCK) {
    if (!STUDENT_ID_REGEX.test(studentId)) {
      return {
        status: 'bad_request',
        httpStatus: 400,
        errorMessage: 'Mã sinh viên không đúng định dạng (ví dụ: B24DCCC001).',
      };
    }
    const found = MOCK_STUDENTS.find((s) => s.studentId === studentId);
    if (!found) {
      return {
        status: 'not_found',
        httpStatus: 404,
        errorMessage: 'Không tìm thấy dữ liệu sinh viên.',
      };
    }
    return { status: 'success', httpStatus: 200, data: found };
  }

  try {
    const res = await academicClient.get<Student>(`/api/students/${studentId}`);
    return { status: 'success', httpStatus: res.status, data: res.data };
  } catch (err) {
    return mapAxiosError<Student>(err, 'Academic Service');
  }
}

export async function fetchTuitionByStudentId(
  rawId: string,
): Promise<ServiceResult<Tuition>> {
  const studentId = normalizeStudentId(rawId);

  if (USE_MOCK) {
    if (!STUDENT_ID_REGEX.test(studentId)) {
      return {
        status: 'bad_request',
        httpStatus: 400,
        errorMessage: 'Mã sinh viên không đúng định dạng (ví dụ: B24DCCC001).',
      };
    }
    const found = MOCK_TUITIONS.find((t) => t.studentId === studentId);
    if (!found) {
      return {
        status: 'not_found',
        httpStatus: 404,
        errorMessage: 'Không tìm thấy dữ liệu học phí của sinh viên.',
      };
    }
    return { status: 'success', httpStatus: 200, data: { ...found } };
  }

  try {
    const res = await financeClient.get<Tuition>(`/api/tuition/${studentId}`);
    return { status: 'success', httpStatus: res.status, data: res.data };
  } catch (err) {
    return mapAxiosError<Tuition>(err, 'Finance Service');
  }
}

export async function payTuition(
  payload: PayTuitionRequest,
): Promise<ServiceResult<Tuition>> {
  const studentId = normalizeStudentId(payload.studentId);

  if (USE_MOCK) {
    const target = MOCK_TUITIONS.find((t) => t.studentId === studentId);
    if (!target) {
      return {
        status: 'not_found',
        httpStatus: 404,
        errorMessage: 'Không tìm thấy hồ sơ học phí.',
      };
    }
    if (
      typeof payload.amount !== 'number' ||
      payload.amount <= 0 ||
      target.remainingDebt === 0 ||
      payload.amount > target.remainingDebt
    ) {
      return {
        status: 'bad_request',
        httpStatus: 400,
        errorMessage: 'Số tiền thanh toán không hợp lệ hoặc vượt quá công nợ.',
      };
    }
    target.paidAmount += payload.amount;
    target.remainingDebt -= payload.amount;
    if (target.remainingDebt === 0) {
      target.paymentStatus = 'DA_HOAN_THANH';
    }
    return { status: 'success', httpStatus: 200, data: { ...target } };
  }

  try {
    const res = await financeClient.post<Tuition>('/api/tuition/pay', {
      studentId,
      amount: payload.amount,
    });
    return { status: 'success', httpStatus: res.status, data: res.data };
  } catch (err) {
    return mapAxiosError<Tuition>(err, 'Finance Service');
  }
}
