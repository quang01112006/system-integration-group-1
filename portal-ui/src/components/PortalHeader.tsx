import { Layout, Tag, Typography } from 'antd';
import { USE_MOCK } from '../services/api';

const { Header } = Layout;
const { Title } = Typography;

export function PortalHeader() {
  return (
    <Header
      style={{
        background: '#ffffff',
        height: 64,
        lineHeight: 'normal',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 32px',
        borderBottom: '1px solid #f0f0f0',
        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.06)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <img
          src="/logo.png"
          alt="PTIT Logo"
          style={{
            display: 'block',
            height: 38,
            width: 'auto',
            objectFit: 'contain',
          }}
        />
        <Title level={4} style={{ color: '#bc1818', margin: 0, lineHeight: 1.2 }}>
          Portal PTIT
        </Title>
      </div>
      <Tag color={USE_MOCK ? 'gold' : 'red'} style={{ margin: 0, fontWeight: 600 }}>
        {USE_MOCK ? 'MOCK MODE' : 'LIVE API (:8000 & :8001)'}
      </Tag>
    </Header>
  );
}
