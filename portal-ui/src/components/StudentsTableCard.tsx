import { Card, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { STUDENT_STATUS_MAP } from '../constants/portal';
import type { Student, StudentStatus } from '../types/portal';

const { Text } = Typography;

interface StudentsTableCardProps {
  loading: boolean;
  students: Student[];
  onSelectStudent: (studentId: string) => void;
}

const columns: ColumnsType<Student> = [
  {
    title: 'Mã sinh viên',
    dataIndex: 'studentId',
    key: 'studentId',
    width: 140,
    render: (id: string) => <Text strong>{id}</Text>,
  },
  {
    title: 'Họ và tên',
    dataIndex: 'fullName',
    key: 'fullName',
  },
  {
    title: 'Lớp',
    dataIndex: 'className',
    key: 'className',
    width: 140,
  },
  {
    title: 'Ngành học',
    dataIndex: 'major',
    key: 'major',
  },
  {
    title: 'Trạng thái',
    dataIndex: 'status',
    key: 'status',
    width: 140,
    render: (status: StudentStatus) => {
      const meta = STUDENT_STATUS_MAP[status] ?? { label: status, color: 'default' };
      return <Tag color={meta.color}>{meta.label}</Tag>;
    },
  },
];

export function StudentsTableCard({
  loading,
  students,
  onSelectStudent,
}: StudentsTableCardProps) {
  return (
    <Card
      title="Danh sách sinh viên"
      extra={
        <Text type="secondary">
          Tổng: <Text strong>{students.length}</Text> sinh viên
        </Text>
      }
    >
      <Table<Student>
        rowKey="studentId"
        size="small"
        loading={loading}
        columns={columns}
        dataSource={students}
        pagination={{ pageSize: 5, showSizeChanger: false }}
        onRow={(record) => ({
          onClick: () => onSelectStudent(record.studentId),
          style: { cursor: 'pointer' },
        })}
      />
    </Card>
  );
}
