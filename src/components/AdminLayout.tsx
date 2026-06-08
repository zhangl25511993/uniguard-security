import React, { useState, useRef, useEffect } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';

type Role = 'admin' | 'employee';

interface Props {
  role: Role;
  onLogout: () => void;
}

interface TopTab {
  key: string;
  label: string;
  defaultPath: string;
}

const roleName: Record<Role, string> = { admin: '张管理', employee: '王小明' };
const roleTitle: Record<Role, string> = { admin: '系统管理员', employee: '员工' };

const topTabs: TopTab[] = [
  { key: '安全总览', label: '安全总览', defaultPath: '/admin/overview' },
  { key: '资产安全', label: '资产安全', defaultPath: '/admin/assets' },
  { key: '风险防护', label: '风险防护', defaultPath: '/admin/safety-fence' },
  { key: '第三方检测', label: '第三方检测', defaultPath: '/admin/mcp-scan' },
  { key: 'Token管控', label: 'Token管控', defaultPath: '/admin/keys' },
  { key: '系统管理', label: '系统管理', defaultPath: '/admin/users' },
];

const tabPathMap: Record<string, string> = {
  '/admin/overview': '安全总览',
  '/admin/assets': '资产安全', '/admin/discovery': '资产安全', '/admin/agent-assess': '资产安全',
  '/admin/safety-fence': '风险防护', '/admin/security-scan': '风险防护', '/admin/risk-handle': '风险防护', '/admin/rules': '风险防护',
  '/admin/mcp-scan': '第三方检测', '/admin/skill-scan': '第三方检测',
  '/admin/keys': 'Token管控', '/admin/quota': 'Token管控', '/admin/models': 'Token管控',
  '/admin/users': '系统管理', '/admin/audit': '系统管理', '/admin/integration': '系统管理',
  '/employee/keys': 'Token管控', '/employee/usage': 'Token管控',
};

function resolveActiveTab(pathname: string): string {
  return tabPathMap[pathname] || '安全总览';
}

const notifications = [
  { text: '赵强的 DeepSeek Key 已被冻结', time: '5分钟前', urgent: true },
  { text: '本月 Token 配额已使用 62%', time: '30分钟前', urgent: false },
  { text: '李铭的 Qwen 调用频率异常升高', time: '1小时前', urgent: true },
];

export const AdminLayout: React.FC<Props> = ({ role, onLogout }) => {
  const [showNotif, setShowNotif] = useState(false);
  const [showUser, setShowUser] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const location = useLocation();

  const activeTopTab = resolveActiveTab(location.pathname);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setShowNotif(false);
      if (userRef.current && !userRef.current.contains(e.target as Node)) setShowUser(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleTabClick = (tab: TopTab) => {
    navigate(tab.defaultPath);
  };

  return (
    <>
      <nav className="topnav">
        <div className="topnav__brand">
          <img src="/红.png" alt="UniGuard" style={{ width: 32, height: 32, borderRadius: 4 }} />
          <span className="topnav__name">UniGuard 智能体安全管理平台</span>
        </div>
        <div className="topnav__tabs">
          {topTabs.map(tab => (
            <button
              key={tab.key}
              className={`topnav__tab${activeTopTab === tab.key ? ' topnav__tab--active' : ''}`}
              onClick={() => handleTabClick(tab)}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="topnav__right">
          <div className="topnav__bell-wrap" ref={notifRef}>
            <button className="topnav__bell" onClick={() => { setShowNotif(!showNotif); setShowUser(false); }}>
              <i className="fa fa-bell" />
              <span className="topnav__bell-badge">3</span>
            </button>
            {showNotif && (
              <div className="dropdown dropdown--notif">
                <div className="dropdown__header">消息通知</div>
                {notifications.map((n, i) => (
                  <div key={i} className={`dropdown__notif-item${n.urgent ? ' dropdown__notif-item--urgent' : ''}`}>
                    <div className="dropdown__notif-dot" />
                    <div>
                      <div className="dropdown__notif-text">{n.text}</div>
                      <div className="dropdown__notif-time">{n.time}</div>
                    </div>
                  </div>
                ))}
                <div className="dropdown__footer" onClick={() => navigate('/admin/audit')}>
                  查看全部通知 →
                </div>
              </div>
            )}
          </div>

          <div className="topnav__user-wrap" ref={userRef}>
            <button className="topnav__user" onClick={() => { setShowUser(!showUser); setShowNotif(false); }}>
              <div className="topnav__avatar">{roleName[role][0]}</div>
              <span className="topnav__user-name">{roleName[role]}</span>
              <i className="fa fa-caret-down" style={{ fontSize: 12, color: '#9ca3af' }} />
            </button>
            {showUser && (
              <div className="dropdown dropdown--user">
                <div className="dropdown__user-info">
                  <div className="topnav__avatar" style={{ width: 40, height: 40, fontSize: 16 }}>{roleName[role][0]}</div>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14, color: '#111827' }}>{roleName[role]}</div>
                    <div style={{ fontSize: 12, color: '#6b7280' }}>{roleTitle[role]}</div>
                  </div>
                </div>
                <div className="dropdown__divider" />
                <button className="dropdown__item" onClick={() => { setShowUser(false); onLogout(); }}>
                  <i className="fa fa-sign-out" style={{ width: 18, textAlign: 'center' }} />
                  退出登录
                </button>
              </div>
            )}
          </div>
        </div>
      </nav>
      <div className="layout">
        <Sidebar role={role} activeTopTab={activeTopTab} />
        <main className="layout__content">
          <Outlet />
        </main>
      </div>
    </>
  );
};
