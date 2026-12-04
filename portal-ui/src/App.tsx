import { useEffect, useState } from 'react';
import { Col, ConfigProvider, Divider, Layout, Row, Typography, message } from 'antd';
import { AcademicCard } from './components/AcademicCard';
import { FinanceCard } from './components/FinanceCard';
import { PortalHeader } from './components/PortalHeader';
import { SearchBarCard } from './components/SearchBarCard';
import { StudentsTableCard } from './components/StudentsTableCard';
import { formatCurrency } from './constants/portal';
import {
  fetchStudentById,
  fetchStudentsList,
  fetchTuitionByStudentId,
  isValidStudentId,
  normalizeStudentId,
  payTuition,
} from './services/api';
import type { ServiceResult, Student, Tuition } from './types/portal';

const { Content } = Layout;
const { Text } = Typography;

export default function App() {
  const [searchInput, setSearchInput] = useState('');
  const [inputError, setInputError] = useState<string | null>(null);
  const [studentsList, setStudentsList] = useState<Student[]>([]);
  const [listLoading, setListLoading] = useState(false);

  const [searchedId, setSearchedId] = useState<string | null>(null);
  const [academicLoading, setAcademicLoading] = useState(false);
  const [financeLoading, setFinanceLoading] = useState(false);

  const [academicResult, setAcademicResult] = useState<ServiceResult<Student>>({
    status: 'idle',
  });
  const [financeResult, setFinanceResult] = useState<ServiceResult<Tuition>>({
    status: 'idle',
  });

  const [payAmount, setPayAmount] = useState<number | null>(null);
  const [payError, setPayError] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setListLoading(true);
    fetchStudentsList()
      .then((list) => {
        if (!cancelled && list !== null) {
          setStudentsList(list);
        }
      })
      .finally(() => {
        if (!cancelled) setListLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const resetSearchResults = () => {
    setSearchedId(null);
    setAcademicResult({ status: 'idle' });
    setFinanceResult({ status: 'idle' });
    setPayAmount(null);
    setPayError(null);
  };

  const handleClearAll = () => {
    setSearchInput('');
    setInputError(null);
    resetSearchResults();
  };

  const handleSearch = async (rawValue?: string) => {
    const normalized = normalizeStudentId(rawValue ?? searchInput);
    setSearchInput(normalized);

    if (!normalized) {
      setInputError('Vui lòng nhập mã sinh viên (ví dụ: B24DCCC001).');
      resetSearchResults();
      return;
    }

    if (!isValidStudentId(normalized)) {
      setInputError('Mã sinh viên không đúng định dạng (ví dụ hợp lệ: B24DCCC001).');
      resetSearchResults();
      return;
    }

    setInputError(null);
    setPayError(null);
    setSearchedId(normalized);
    setAcademicLoading(true);
    setFinanceLoading(true);

    const academicPromise = fetchStudentById(normalized)
      .then((res) => setAcademicResult(res))
      .catch(() =>
        setAcademicResult({ status: 'error', errorMessage: 'Lỗi gọi Academic Service.' }),
      )
      .finally(() => setAcademicLoading(false));

    const financePromise = fetchTuitionByStudentId(normalized)
      .then((res) => {
        setFinanceResult(res);
        if (res.status === 'success' && res.data) {
          setPayAmount(res.data.remainingDebt > 0 ? res.data.remainingDebt : null);
        }
      })
      .catch(() =>
        setFinanceResult({ status: 'error', errorMessage: 'Lỗi gọi Finance Service.' }),
      )
      .finally(() => setFinanceLoading(false));

    await Promise.allSettled([academicPromise, financePromise]);
  };

  const handleConfirmPay = async () => {
    if (!financeResult.data) return;

    if (payAmount === null || payAmount === undefined || Number.isNaN(payAmount)) {
      setPayError('Vui lòng nhập số tiền cần đóng.');
      return;
    }

    if (payAmount <= 0) {
      setPayError('Số tiền thanh toán phải lớn hơn 0.');
      return;
    }

    if (!Number.isInteger(payAmount)) {
      setPayError('Số tiền thanh toán phải là số nguyên dương.');
      return;
    }

    if (payAmount > financeResult.data.remainingDebt) {
      setPayError(
        `Số tiền không được vượt quá công nợ còn lại (${formatCurrency(financeResult.data.remainingDebt)}).`,
      );
      return;
    }

    setPayError(null);
    setPaying(true);
    const res = await payTuition({
      studentId: financeResult.data.studentId,
      amount: payAmount,
    });
    setPaying(false);

    if (res.status === 'success' && res.data) {
      setFinanceResult(res);
      setPayAmount(res.data.remainingDebt > 0 ? res.data.remainingDebt : null);
      message.success('Đóng học phí thành công!');
    } else {
      setPayError(res.errorMessage || 'Đóng học phí thất bại.');
    }
  };

  return (
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: '#bc1818',
          borderRadius: 8,
        },
      }}
    >
      <Layout style={{ minHeight: '100vh', width: '100%', background: '#f6f7f9' }}>
        <PortalHeader />

        <Content style={{ width: '100%', padding: '24px 32px' }}>
          <SearchBarCard
            searchInput={searchInput}
            searchedId={searchedId}
            inputError={inputError}
            loading={academicLoading || financeLoading}
            studentsList={studentsList}
            onInputChange={(val) => {
              setSearchInput(val);
              if (inputError) setInputError(null);
            }}
            onSearch={handleSearch}
            onClearAll={handleClearAll}
          />

          {searchedId && (
            <Divider titlePlacement="left">
              Kết quả tra cứu cho: <Text code>{searchedId}</Text>
            </Divider>
          )}

          <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
            <Col xs={24} md={12}>
              <AcademicCard
                loading={academicLoading}
                searchedId={searchedId}
                result={academicResult}
              />
            </Col>
            <Col xs={24} md={12}>
              <FinanceCard
                loading={financeLoading}
                searchedId={searchedId}
                result={financeResult}
                payAmount={payAmount}
                payError={payError}
                paying={paying}
                onPayAmountChange={(val) => {
                  setPayAmount(val);
                  if (payError) setPayError(null);
                }}
                onConfirmPay={handleConfirmPay}
              />
            </Col>
          </Row>

          <StudentsTableCard
            loading={listLoading}
            students={studentsList}
            onSelectStudent={handleSearch}
          />
        </Content>
      </Layout>
    </ConfigProvider>
  );
}
