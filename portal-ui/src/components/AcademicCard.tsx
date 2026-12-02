import { Alert, Card, Descriptions, Skeleton, Tag, Typography } from 'antd';
import { STUDENT_STATUS_MAP } from '../constants/portal';
import type { ServiceResult, Student } from '../types/portal';

const { Text } = Typography;

interface AcademicCardProps {
  loading: boolean;
  searchedId: string | null;
  result: ServiceResult<Student>;
}

export function AcademicCard({ loading, searchedId, result }: AcademicCardProps) {
  const renderBody = () => {
    if (loading) {
      return <Skeleton active paragraph={{ rows: 4 }} />;
    }

    if (result.status === 'idle') {
      return <Text type="secondary">Nhập mã sinh viên hợp lệ để xem thông tin.</Text>;
    }

    if (result.status === 'success' && result.data) {
      const s = result.data;
      const statusMeta = STUDENT_STATUS_MAP[s.status] ?? {
        label: s.status,
        color: 'default',
      };

      return (
        <Descriptions column={1} bordered size="small">
          <Descriptions.Item label="Mã sinh viên">
            <Text strong>{s.studentId}</Text>
          </Descriptions.Item>
          <Descriptions.Item label="Họ và tên">{s.fullName}</Descriptions.Item>
          <Descriptions.Item label="Lớp">{s.className}</Descriptions.Item>
          <Descriptions.Item label="Ngành học">{s.major}</Descriptions.Item>
          <Descriptions.Item label="Trạng thái">
            <Tag color={statusMeta.color}>{statusMeta.label}</Tag>
          </Descriptions.Item>
        </Descriptions>
      );
    }

    if (result.status === 'not_found') {
      return (
        <Alert
          type="warning"
          showIcon
          title="Không tìm thấy dữ liệu (HTTP 404)"
          description={`Không tồn tại sinh viên mã ${searchedId ?? ''} trong hệ thống Đào tạo.`}
        />
      );
    }

    if (result.status === 'unavailable') {
      return (
        <Alert
          type="warning"
          showIcon
          title="Không thể kết nối tới Dịch vụ Đào tạo"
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
            : 'Lỗi hệ thống Đào tạo'
        }
        description={result.errorMessage}
      />
    );
  };

  return (
    <Card
      title="1. Thông tin Hành chính / Đào tạo (Academic)"
      extra={<Tag color="blue">:8000</Tag>}
      style={{ height: '100%' }}
      styles={{ body: { minHeight: 180 } }}
    >
      {renderBody()}
    </Card>
  );
}
