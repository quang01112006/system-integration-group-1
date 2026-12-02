import { Alert, AutoComplete, Button, Card, Space, Typography } from 'antd';
import type { Student } from '../types/portal';

const { Text } = Typography;

interface SearchBarCardProps {
  searchInput: string;
  searchedId: string | null;
  inputError: string | null;
  loading: boolean;
  studentsList: Student[];
  onInputChange: (value: string) => void;
  onSearch: (overrideValue?: string) => void;
  onClearAll: () => void;
}

const QUICK_TEST_CASES = [
  { id: 'B24DCCC001', label: 'B24DCCC001 (Đủ 2 bên)' },
  { id: 'B24DCCC015', label: 'B24DCCC015 (Lệch Finance 404)' },
  { id: 'B24DCCC999', label: 'B24DCCC999 (404 cả 2)' },
  { id: 'abc123', label: 'abc123 (Sai định dạng 400)' },
];

export function SearchBarCard({
  searchInput,
  searchedId,
  inputError,
  loading,
  studentsList,
  onInputChange,
  onSearch,
  onClearAll,
}: SearchBarCardProps) {
  return (
    <Card title="Tra cứu thông tin tổng hợp" style={{ marginBottom: 20 }}>
      <Space direction="vertical" size="small" style={{ width: '100%' }}>
        <Space.Compact style={{ width: '100%', maxWidth: 540 }}>
          <AutoComplete
            style={{ width: '100%' }}
            allowClear
            options={studentsList.map((s) => ({
              value: s.studentId,
              label: `${s.studentId} — ${s.fullName}`,
            }))}
            value={searchInput}
            onChange={onInputChange}
            onSelect={(val) => onSearch(val)}
            onClear={onClearAll}
            placeholder="Nhập mã sinh viên (vd: B24DCCC001)"
            filterOption={(inputValue, option) =>
              (option?.label ?? '')
                .toUpperCase()
                .includes(inputValue.trim().toUpperCase())
            }
            onKeyDown={(e) => {
              if (e.key === 'Enter') onSearch();
            }}
          />
          <Button type="primary" loading={loading} onClick={() => onSearch()}>
            Tra cứu
          </Button>
        </Space.Compact>

        {inputError && <Alert type="error" showIcon title={inputError} />}

        <Space wrap size="small">
          <Text type="secondary">Test nhanh:</Text>
          {QUICK_TEST_CASES.map((item) => {
            const isActive =
              !inputError && searchedId === item.id.toUpperCase();
            return (
              <Button
                key={item.id}
                size="small"
                type={isActive ? 'primary' : 'default'}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => onSearch(item.id)}
              >
                {item.label}
              </Button>
            );
          })}
        </Space>
      </Space>
    </Card>
  );
}
