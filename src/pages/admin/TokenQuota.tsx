import React, { useState, useEffect } from 'react';
import { getUsers } from '../../api/admin';

interface ApiUser { id: number; name: string; department: string; email?: string; status: string; }

const tabDefs = [
  { key: 'overview', label: '用户状态总览', icon: 'fa-building' },
  { key: 'dept', label: '按部门查看', icon: 'fa-sitemap' },
];

const MOCK_USERS: ApiUser[] = [
  { id: 1, name: '张伟', department: '客户服务部', email: 'zhangwei@corp.com', status: 'active' },
  { id: 2, name: '李明', department: '数据平台部', email: 'liming@corp.com', status: 'active' },
  { id: 3, name: '王芳', department: '研发中心', email: 'wangfang@corp.com', status: 'active' },
  { id: 4, name: '赵强', department: '国际业务部', email: 'zhaoqiang@corp.com', status: 'frozen' },
  { id: 5, name: '陈静', department: '市场部', email: 'chenjing@corp.com', status: 'active' },
  { id: 6, name: '刘洋', department: '人力资源部', email: 'liuyang@corp.com', status: 'frozen' },
];

export const TokenQuota: React.FC = () => {
  const [users, setUsers] = useState<ApiUser[]>(MOCK_USERS);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('overview');
  const [expandedDept, setExpandedDept] = useState<string | null>(null);

  const loadUsers = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getUsers();
      if (Array.isArray(data) && data.length > 0) setUsers(data);
    } catch {
      // Use mock data already set as default
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const departments = [...new Set(users.map(u => u.department).filter(Boolean))];
  const activeUsers = users.filter(u => u.status === 'active').length;
  const frozenUsers = users.filter(u => u.status === 'frozen').length;
  const deptUsers = (deptName: string) => users.filter(u => u.department === deptName);

  if (loading) {
    return <div className="page-loading">加载中...</div>;
  }

  return (
    <div>
      {error && (
        <div style={{ background: '#fef2f2', color: '#dc2626', padding: '10px 16px', borderRadius: 'var(--radius-btn)', marginBottom: 16, fontSize: 13 }}>
          {error}
          <button style={{ marginLeft: 12, background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: 12 }}
            onClick={() => setError('')}>关闭</button>
        </div>
      )}

      <div className="tab-bar mb-16">
        {tabDefs.map(t => (
          <button key={t.key} className={`tab-btn${tab === t.key ? ' tab-btn--active' : ''}`} onClick={() => setTab(t.key)}>
            <i className={`fa ${t.icon}`} style={{ marginRight: 6 }} />{t.label}
          </button>
        ))}
      </div>

      {/* ===== 用户状态总览 ===== */}
      {tab === 'overview' && (
        <div>
          <div className="grid-4 mb-16">
            {[
              { label: '总用户数', value: users.length, sub: `活跃 ${activeUsers} · 冻结 ${frozenUsers}` },
              { label: '部门数', value: departments.length, sub: departments.join(' · ') || '—' },
              { label: '活跃率', value: `${users.length > 0 ? Math.round((activeUsers / users.length) * 100) : 0}%`, sub: `${activeUsers} / ${users.length} 人` },
              { label: '冻结账户', value: frozenUsers, sub: frozenUsers > 0 ? '需管理员处理' : '无异常' },
            ].map((s, i) => (
              <div className="stat-card stat-card--blue" key={i}>
                <div className="stat-card__label">{s.label}</div>
                <div className="stat-card__value" style={{ fontSize: 22 }}>{s.value}</div>
                <div className="stat-card__sub stat-card__sub--muted">{s.sub}</div>
              </div>
            ))}
          </div>

          <div className="card">
            <div className="card__header">所有用户</div>
            <table className="data-table">
              <thead>
                <tr>
                  <th>员工</th>
                  <th>部门</th>
                  <th>邮箱</th>
                  <th>状态</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td style={{ fontWeight: 500 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{ width: 28, height: 28, borderRadius: '50%', background: u.status === 'frozen' ? '#fee2e2' : 'var(--primary-light)', color: u.status === 'frozen' ? 'var(--red)' : 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, flexShrink: 0 }}>
                          {u.name[0]}
                        </div>
                        {u.name}
                      </div>
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>{u.department}</td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: 12 }}>{u.email || '—'}</td>
                    <td>
                      <span className={`tag tag--${u.status === 'frozen' ? 'red' : 'green'}`}>
                        {u.status === 'frozen' ? '已冻结' : '正常'}
                      </span>
                    </td>
                  </tr>
                ))}
                {users.length === 0 && (
                  <tr><td colSpan={4} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>暂无用户数据</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ===== 按部门查看 ===== */}
      {tab === 'dept' && (
        <div className="flex-col" style={{ gap: 16 }}>
          {departments.map((deptName, di) => {
            const staffList = deptUsers(deptName);
            const deptActive = staffList.filter(u => u.status === 'active').length;
            const deptFrozen = staffList.filter(u => u.status === 'frozen').length;
            const isExpanded = expandedDept === deptName;

            return (
              <div key={di} className="card">
                <div style={{
                  padding: '14px 20px', cursor: 'pointer',
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  borderBottom: isExpanded ? '1px solid var(--border-light)' : 'none',
                }} onClick={() => setExpandedDept(isExpanded ? null : deptName)}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <i className={`fa fa-chevron-${isExpanded ? 'down' : 'right'}`}
                      style={{ color: 'var(--text-muted)', width: 14, fontSize: 12, transition: 'transform 0.2s' }} />
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14, color: '#111827' }}>{deptName}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 2 }}>
                        {staffList.length} 人 · 活跃 {deptActive} · 冻结 {deptFrozen}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div className="quota-bar quota-bar--sm" style={{ width: 120, height: 8 }}>
                      <div className="quota-bar__fill" style={{
                        width: `${staffList.length > 0 ? Math.round((deptActive / staffList.length) * 100) : 0}%`,
                        background: deptFrozen > 0 ? 'var(--orange)' : 'var(--green)',
                      }} />
                    </div>
                    <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                      {staffList.length > 0 ? Math.round((deptActive / staffList.length) * 100) : 0}% 活跃
                    </span>
                  </div>
                </div>

                {isExpanded && (
                  <div style={{ borderTop: '1px solid var(--border-light)' }}>
                    <div style={{ padding: '10px 20px', background: '#f9fafb', fontSize: 11, color: 'var(--text-secondary)' }}>
                      部门员工 {staffList.length} 人
                    </div>
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>员工</th>
                          <th>邮箱</th>
                          <th>状态</th>
                        </tr>
                      </thead>
                      <tbody>
                        {staffList.map((u) => (
                          <tr key={u.id}>
                            <td style={{ fontWeight: 500 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <div style={{ width: 24, height: 24, borderRadius: '50%', background: u.status === 'frozen' ? '#fee2e2' : 'var(--primary-light)', color: u.status === 'frozen' ? 'var(--red)' : 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 700, flexShrink: 0 }}>
                                  {u.name[0]}
                                </div>
                                {u.name}
                              </div>
                            </td>
                            <td style={{ color: 'var(--text-secondary)', fontSize: 12 }}>{u.email || '—'}</td>
                            <td>
                              <span className={`tag tag--${u.status === 'frozen' ? 'red' : 'green'}`}>
                                {u.status === 'frozen' ? '已冻结' : '正常'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })}
          {departments.length === 0 && (
            <div className="card">
              <div className="card__body" style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>暂无部门数据</div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
