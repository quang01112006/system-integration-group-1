import {
  Alert,
  Button,
  Card,
  Col,
  Descriptions,
  InputNumber,
  Row,
  Skeleton,
  Space,
  Statistic,
  Tag,
  Typography,
} from 'antd';
import { PAYMENT_STATUS_MAP, formatCurrency } from '../constants/portal';
import type { ServiceResult, Tuition } from '../types/portal';

const { Text } = Typography;

interface FinanceCardProps {
  loading: boolean;
  searchedId: string | null;
  result: ServiceResult<Tuition>;
  payAmount: number | null;
  payError: string | null;
  paying: boolean;
  onPayAmountChange: (value: number | null) => void;
  onConfirmPay: () => void;
}

export function FinanceCard({
  loading,
  searchedId,
  result,
  payAmount,
  payError,
  paying,
  onPayAmountChange,
  onConfirmPay,
}: FinanceCardProps) {
  const renderBody = () => {
    if (loading) {
      return <Skeleton active paragraph={{ rows: 4 }} />;
    }

    if (result.status === 'idle') {
      return <Text type="secondary">Nhập mã sinh viên hợp lệ để xem học phí.</Text>;
    }

    if (result.status === 'success' && result.data) {
      const t = result.data;
      const payMeta = PAYMENT_STATUS_MAP[t.paymentStatus] ?? {
        label: t.paymentStatus,
        color: 'default',
      };

      return (
        <Space direction="vertical" size="middle" style={{ width: '100%' }}>
          <Row gutter={16}>
            <Col span={8}>
              <Statistic
                title="Tổng học phí"
                value={t.totalFee}
                groupSeparator="."
                suffix="₫"
              />
            </Col>
            <Col span={8}>
              <Statistic
                title="Đã đóng"
                value={t.paidAmount}
                groupSeparator="."
                suffix="₫"
                styles={{ content: { color: '#389e0d' } }}
              />
            </Col>
            <Col span={8}>
              <Statistic
                title="Còn nợ"
                value={t.remainingDebt}
                groupSeparator="."
                suffix="₫"
                styles={{
                  content: { color: t.remainingDebt > 0 ? '#cf1322' : '#389e0d' },
                }}
              />
            </Col>
          </Row>

          <Descriptions column={1} bordered size="small">
            <Descriptions.Item label="Học kỳ">{t.semester}</Descriptions.Item>
            <Descriptions.Item label="Trạng thái thanh toán">
              <Tag color={payMeta.color}>{payMeta.label}</Tag>
            </Descriptions.Item>
          </Descriptions>

          {t.remainingDebt > 0 ? (
            <Card
              size="small"
              title="Thanh toán học phí (POST /api/tuition/pay)"
              style={{ background: '#fafafa' }}
            >
              <Space direction="vertical" size="small" style={{ width: '100%' }}>
                <Text type="secondary">
                  Còn nợ tối đa:{' '}
                  <Text strong type="danger">
                    {formatCurrency(t.remainingDebt)}
                  </Text>
                </Text>
                <Space.Compact style={{ width: '100%' }}>
                  <InputNumber
                    style={{ width: '100%' }}
                    step={500000}
                    value={payAmount}
                    onChange={onPayAmountChange}
                    formatter={(val) =>
                      val !== undefined && val !== null
                        ? `${val}`.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
                        : ''
                    }
                    parser={(val) => {
                      const cleaned = val?.replace(/\./g, '').trim() ?? '';
                      if (cleaned === '' || cleaned === '-') return null as unknown as number;
                      const parsed = Number(cleaned);
                      return Number.isNaN(parsed) ? (null as unknown as number) : parsed;
                    }}
                    addonAfter="VNĐ"
                  />
                  <Button type="primary" loading={paying} onClick={onConfirmPay}>
                    Đóng học phí
                  </Button>
                </Space.Compact>
                {payError && <Alert type="error" showIcon title={payError} />}
              </Space>
            </Card>
          ) : (
            <Alert
              type="success"
              showIcon
              title="Sinh viên đã hoàn thành 100% học phí kỳ này."
            />
          )}
        </Space>
      );
    }

    if (result.status === 'not_found') {
      return (
        <Alert
          type="warning"
          showIcon
          title="Không tìm thấy dữ liệu (HTTP 404)"
          description={`Chưa có hồ sơ học phí cho mã ${searchedId ?? ''} trên hệ thống Tài chính.`}
        />
      );
    }

    if (result.status === 'unavailable') {
      return (
        <Alert
          type="warning"
          showIcon
          title="Không thể kết nối tới Dịch vụ Tài chính"
          description={result.errorMessage}
          action={<Tag color="orange">NETWORK_ERROR</Tag>}
        />
      );
    }

    const alertType = result.status === 'error' ? 'error' : 'warning';

    return (
      <Alert
        type={alertType}
        showIcon
        title={
          result.httpStatus
            ? `Lỗi HTTP ${result.httpStatus}`
            : 'Lỗi hệ thống Tài chính'
        }
        description={result.errorMessage}
      />
    );
  };

  return (
    <Card
      title="2. Thông tin Học phí (Finance)"
      extra={<Tag color="purple">:8001</Tag>}
      style={{ height: '100%' }}
      styles={{ body: { minHeight: 180 } }}
    >
      {renderBody()}
    </Card>
  );
}
