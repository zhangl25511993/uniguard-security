import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';

interface MenuItem {
  path: string;
  label: string;
  icon: string;
  activeMatch?: string; // query string to match for active state
}

interface MenuGroup {
  id: string;
  title: string;
  items: MenuItem[];
}

const adminMenu: MenuGroup[] = [
  {
    id: '安全总览',
    title: '安全总览',
    items: [
      { path: '/admin/overview', label: '管理视角', icon: 'fa-briefcase' },
      { path: '/admin/overview?view=ops', label: '运营视角', icon: 'fa-bar-chart', activeMatch: 'view=ops' },
    ],
  },
  {
    id: '资产安全',
    title: '资产安全',
    items: [
      { path: '/admin/assets', label: '资产清单', icon: 'fa-th-list' },
      { path: '/admin/discovery', label: '资产发现', icon: 'fa-search' },
      { path: '/admin/agent-assess', label: '安全评估', icon: 'fa-check-square-o' },
    ],
  },
  {
    id: '风险防护',
    title: '风险防护',
    items: [
      { path: '/admin/safety-fence', label: '安全围栏', icon: 'fa-shield' },
      { path: '/admin/security-scan', label: '实时检测', icon: 'fa-crosshairs' },
      { path: '/admin/risk-handle', label: '告警处置', icon: 'fa-warning' },
      { path: '/admin/rules', label: '规则策略', icon: 'fa-sliders-h' },
    ],
  },
  {
    id: '第三方检测',
    title: '第三方检测',
    items: [
      { path: '/admin/mcp-scan', label: 'MCP 安全检测', icon: 'fa-plug' },
      { path: '/admin/skill-scan', label: 'Skill 安全检测', icon: 'fa-puzzle-piece' },
    ],
  },
  {
    id: 'Token管控',
    title: 'Token 管控',
    items: [
      { path: '/admin/keys', label: 'Key 分发', icon: 'fa-key' },
      { path: '/admin/quota', label: '配额管理', icon: 'fa-database' },
      { path: '/admin/models', label: '模型配置', icon: 'fa-cogs' },
    ],
  },
  {
    id: '系统管理',
    title: '系统管理',
    items: [
      { path: '/admin/users', label: '人员管理', icon: 'fa-users' },
      { path: '/admin/audit', label: '审计日志', icon: 'fa-file-text-o' },
      { path: '/admin/integration', label: '集成设置', icon: 'fa-plug' },
    ],
  },
];

const employeeMenu: MenuGroup[] = [
  {
    id: 'Token管控',
    title: '我的 Key',
    items: [
      { path: '/employee/keys', label: 'Key 概览', icon: 'fa-key' },
      { path: '/employee/usage', label: '使用记录', icon: 'fa-list-alt' },
    ],
  },
];

type Role = 'admin' | 'employee';

interface Props {
  role: Role;
  activeTopTab: string;
}

export const Sidebar: React.FC<Props> = ({ role, activeTopTab }) => {
  const menus = role === 'admin' ? adminMenu : employeeMenu;
  const currentGroup = menus.find(g => g.id === activeTopTab);
  const location = useLocation();

  if (!currentGroup || currentGroup.items.length === 0) return null;

  const isItemActive = (item: MenuItem) => {
    if (item.activeMatch) {
      return location.pathname === item.path.split('?')[0] && location.search.includes(item.activeMatch);
    }
    // For overview items, match precisely
    if (item.path === '/admin/overview' && !item.activeMatch) {
      return location.pathname === '/admin/overview' && !location.search.includes('view=ops');
    }
    return location.pathname === item.path || location.pathname.startsWith(item.path + '/');
  };

  return (
    <aside className="sidebar">
      <div className="sidebar__group">
        <div className="sidebar__group-title">{currentGroup.title}</div>
        {currentGroup.items.map((item, ii) => (
          <NavLink
            key={ii}
            to={item.path}
            className={() =>
              `sidebar__item${isItemActive(item) ? ' sidebar__item--active' : ''}`
            }
          >
            <i className={`fa ${item.icon} sidebar__item-icon`} />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </div>
    </aside>
  );
};
