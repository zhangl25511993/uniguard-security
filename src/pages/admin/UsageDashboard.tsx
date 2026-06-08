import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { StatCard } from '../../components/StatCard';
import { LineChart } from '../../components/LineChart';
import { DonutChart } from '../../components/DonutChart';
import { getDashboardData, getTrend } from '../../api/admin';
import type { DashboardData } from '../../api/admin';
import type { TrendSeries } from '../../data/mock';

type TrendPeriod = '7d' | '30d' | 'month';

const todoIcons: Record<string, string> = {
  alert: 'fa-exclamation-circle',
  overuse: 'fa-arrow-up',
  expire: 'fa-clock-o',
  review: 'fa-search',
};

const quickLinks = [
  { path: '/admin/keys', icon: 'fa-key', cls: 'red', label: 'Key 分发', desc: '分配与管理' },
  { path: '/admin/users', icon: 'fa-users', cls: 'orange', label: '人员管理', desc: '用户与权限' },
  { path: '/admin/security-scan', icon: 'fa-shield', cls: 'red', label: '安全扫描', desc: '内容安全检测' },
  { path: '/admin/mcp-scan', icon: 'fa-plug', cls: 'orange', label: 'MCP 扫描', desc: '端点风险评估' },
  { path: '/admin/agent-assess', icon: 'fa-check-square-o', cls: 'green', label: '智能体评估', desc: '四维安全评估' },
  { path: '/admin/risk-handle', icon: 'fa-warning', cls: 'red', label: '风险处置', desc: '告警处理' },
  { path: '/admin/audit', icon: 'fa-file-text-o', cls: 'green', label: '审计日志', desc: '操作记录' },
  { path: '/admin/models', icon: 'fa-cogs', cls: 'orange', label: '模型配置', desc: '模型接入' },
  { path: '/admin/quota', icon: 'fa-database', cls: 'green', label: '配额管理', desc: 'Token限额' },
];

const PAGE_SIZE = 4;

export const UsageDashboard: React.FC = () => {
  const [period, setPeriod] = useState<TrendPeriod>('7d');
  const [selectedDept, setSelectedDept] = useState<string | null>(null);
  const [todoPage, setTodoPage] = useState(0);
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dashData, setDashData] = useState<DashboardData | null>(null);
  const [trendData, setTrendData] = useState<TrendSeries[]>([]);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [dash, trendRes] = await Promise.all([
        getDashboardData(),
        getTrend(period === '7d' ? 7 : period === '30d' ? 30 : new Date().getDate()),
      ]);
      setDashData(dash);

      if (trendRes && Array.isArray(trendRes)) {
        const series: TrendSeries = {
          name: '实际消耗',
          color: '#dc2626',
          data: trendRes.map((p: any) => ({
            date: p.date || p.label || '',
            value: p.value || p.tokens || 0,
          })),
        };
        setTrendData([series]);
      }
    } catch (err: any) {
      setError(err?.message || '加载数据失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [period]);

  const deptData = selectedDept && dashData
    ? dashData.departmentQuotas.find(d => d.name === selectedDept)
    : null;
  const todoItems = dashData?.todoItems || [];
  const totalTodoPages = Math.ceil(todoItems.length / PAGE_SIZE) || 1;
  const todoStart = todoPage * PAGE_SIZE;
  const visibleTodos = todoItems.slice(todoStart, todoStart + PAGE_SIZE);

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

      {/* Row 1: Stat cards */}
      <div className="grid-4 mb-16">
        {(dashData?.stats || []).map((s, i) => (
          <StatCard key={i} {...s} />
        ))}
      </div>

      {/* Row 2: Three columns */}
      <div className="grid-3 mb-16">
        {/* 配额总览 */}
        <div className="card">
          <div className="card__header" style={{ padding: '10px 16px' }}>
            <span style={{ fontSize: 13 }}>Token 配额使用总览</span>
            <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>本月</span>
          </div>
          <div className="card__body" style={{ padding: '10px 14px' }}>
            {dashData?.enterpriseQuota && (
              <div style={{ marginBottom: 8, padding: '8px 10px', background: '#f9fafb', borderRadius: 'var(--radius-btn)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 4 }}>
                  <span style={{ fontSize: 11, fontWeight: 600, color: '#111827' }}>
                    <i className="fa fa-building" style={{ color: 'var(--text-muted)', marginRight: 4 }} />
                    企业整体
                  </span>
                  <span>
                    <span style={{ fontSize: 14, fontWeight: 700, color: '#111827' }}>{dashData.enterpriseQuota.used}K</span>
                    <span style={{ fontSize: 10, color: 'var(--text-secondary)' }}> / {dashData.enterpriseQuota.quota}K</span>
                  </span>
                </div>
                <div className="quota-bar quota-bar--sm" style={{ height: 8 }}>
                  <div className="quota-bar__fill" style={{
                    width: `${Math.min(100, (dashData.enterpriseQuota.used / Math.max(1, dashData.enterpriseQuota.quota)) * 100)}%`,
                  }} />
                </div>
                <div style={{ fontSize: 9, color: 'var(--text-secondary)', marginTop: 3 }}>
                  已使用 {Math.round((dashData.enterpriseQuota.used / Math.max(1, dashData.enterpriseQuota.quota)) * 100)}% · 剩余 {Math.max(0, dashData.enterpriseQuota.quota - dashData.enterpriseQuota.used)}K
                </div>
              </div>
            )}

            <div style={{ fontSize: 10, fontWeight: 600, color: '#374151', marginBottom: 4 }}>分部门进度</div>
            {(dashData?.departmentQuotas || []).length === 0 && (
              <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: 12, padding: 20 }}>
                暂无部门数据
              </div>
            )}
            {(dashData?.departmentQuotas || []).map((dept, i) => {
              const pct = Math.round((dept.used / Math.max(1, dept.quota)) * 100);
              const isOver = pct > 90;
              const isWarn = pct > 70 && pct <= 90;
              const barColor = isOver ? 'var(--red)' : isWarn ? 'var(--orange)' : '#dc2626';
              const active = selectedDept === dept.name;
              return (
                <div key={i}>
                  <div
                    className={`dept-row${active ? ' dept-row--active' : ''}`}
                    onClick={() => setSelectedDept(active ? null : dept.name)}
                    style={{ padding: '5px 8px', marginBottom: i < (dashData?.departmentQuotas || []).length - 1 ? 2 : 0 }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ fontSize: 11, color: '#374151', width: 44, flexShrink: 0 }}>{dept.name}</span>
                      <div className="quota-bar quota-bar--sm" style={{ flex: 1, height: 7 }}>
                        <div className="quota-bar__fill" style={{ width: `${Math.min(100, pct)}%`, background: barColor }} />
                      </div>
                      <span style={{ fontSize: 10, fontWeight: 600, color: barColor, flexShrink: 0, width: 28, textAlign: 'right' }}>{pct}%</span>
                    </div>
                  </div>

                  {active && dept.users && dept.users.length > 0 && (
                    <div style={{ margin: '4px 0 6px 8px', padding: '6px 8px', background: '#fef2f2', borderRadius: 'var(--radius-btn)', border: '1px solid #fecaca' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                        <span style={{ fontSize: 10, fontWeight: 600, color: '#111827' }}>{dept.name} Top {Math.min(5, dept.users.length)}</span>
                        <span style={{ fontSize: 9, color: 'var(--text-muted)', cursor: 'pointer' }}
                          onClick={(e) => { e.stopPropagation(); setSelectedDept(null); }}>
                          <i className="fa fa-times" style={{ marginRight: 2 }} />收起
                        </span>
                      </div>
                      {dept.users.slice(0, 5).map((u, j) => {
                        const maxUsage = Math.max(1, dept.users![0]?.usage || 1);
                        return (
                          <div key={j} className="hbar" style={{ marginBottom: j < Math.min(4, dept.users.length - 1) ? 3 : 0 }}>
                            <span className="hbar__label" style={{ width: 36, fontSize: 10 }}>{u.name}</span>
                            <div className="hbar__track" style={{ height: 10 }}>
                              <div className={`hbar__fill${u.abnormal ? ' hbar__fill--warn' : ''}`}
                                style={{ width: `${(u.usage / maxUsage) * 100}%` }} />
                            </div>
                            <span className="hbar__value" style={{ width: 32, fontSize: 10 }}>{u.usage}K</span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Token 消耗趋势 */}
        <div className="card">
          <div className="card__header" style={{ padding: '10px 16px' }}>
            <span style={{ fontSize: 13 }}>Token 消耗趋势</span>
            <div style={{ display: 'flex', gap: 4 }}>
              {(['7d', '30d', 'month'] as TrendPeriod[]).map(p => (
                <button
                  key={p}
                  className={`role-switcher__btn${period === p ? ' role-switcher__btn--active' : ''}`}
                  onClick={() => setPeriod(p)}
                  style={{ fontSize: 11, padding: '3px 10px' }}
                >
                  {p === '7d' ? '近7天' : p === '30d' ? '近30天' : '本月'}
                </button>
              ))}
            </div>
          </div>
          <div className="card__body" style={{ padding: '10px 14px', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            {trendData.length > 0 ? (
              <LineChart data={trendData} height={170} avgLabel="日均消耗" growthLabel="趋势变化" />
            ) : (
              <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 40 }}>暂无趋势数据</div>
            )}
          </div>
        </div>

        {/* 模型用量占比 */}
        <div className="card">
          <div className="card__header" style={{ padding: '10px 16px' }}>
            <span style={{ fontSize: 13 }}>模型用量占比</span>
          </div>
          <div className="card__body" style={{ padding: '14px', flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            {(dashData?.modelUsages || []).length > 0 ? (
              <DonutChart data={dashData!.modelUsages} total={`${dashData!.modelUsages.reduce((s, m) => s + m.pct, 0)}%`} size={120} thickness={14} />
            ) : (
              <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: 12 }}>
                暂无使用数据
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Row 3: 待办事项 + 快速入口 */}
      <div className="flex-row">
        {/* 待办事项 with pagination */}
        <div className="flex-1 card">
          <div className="card__header">
            <span>待办事项</span>
            <span className="tag tag--red" style={{ fontSize: 10 }}>{todoItems.filter(t => t.urgent).length} 紧急</span>
          </div>
          <div className="card__body" style={{ padding: '8px 12px' }}>
            {todoItems.length === 0 ? (
              <div style={{ padding: 30, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                暂无待办事项
              </div>
            ) : (
              <div className="todo-list">
                {visibleTodos.map((todo, i) => (
                  <div
                    key={i}
                    className={`todo-item${todo.urgent ? ' todo-item--urgent' : ''}`}
                    style={{ cursor: 'default' }}
                  >
                    <div className={`todo-item__icon todo-item__icon--${todo.type}`}>
                      <i className={`fa ${todoIcons[todo.type] || 'fa-circle'}`} />
                    </div>
                    <div className="todo-item__content">
                      <div className="todo-item__title">{todo.title}</div>
                      <div className="todo-item__detail">{todo.detail}</div>
                    </div>
                    <span className="todo-item__time">{todo.time}</span>
                  </div>
                ))}
              </div>
            )}
            {todoItems.length > PAGE_SIZE && (
              <div className="pagination">
                <button className="pagination__btn" onClick={() => setTodoPage(p => Math.max(0, p - 1))} disabled={todoPage === 0}>
                  <i className="fa fa-chevron-left" style={{ fontSize: 9 }} />
                </button>
                {Array.from({ length: totalTodoPages }, (_, i) => (
                  <button
                    key={i}
                    className={`pagination__btn${todoPage === i ? ' pagination__btn--active' : ''}`}
                    onClick={() => setTodoPage(i)}
                  >
                    {i + 1}
                  </button>
                ))}
                <button className="pagination__btn" onClick={() => setTodoPage(p => Math.min(totalTodoPages - 1, p + 1))} disabled={todoPage >= totalTodoPages - 1}>
                  <i className="fa fa-chevron-right" style={{ fontSize: 9 }} />
                </button>
                <span className="pagination__info">共 {todoItems.length} 条</span>
              </div>
            )}
          </div>
        </div>

        {/* 快速入口 */}
        <div className="flex-1 card">
          <div className="card__header">
            <span>快速入口</span>
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>常用功能</span>
          </div>
          <div className="card__body">
            <div className="quick-links">
              {quickLinks.map((link, i) => (
                <div key={i} className="quick-link" onClick={() => navigate(link.path)}>
                  <div className={`quick-link__icon quick-link__icon--${link.cls}`}>
                    <i className={`fa ${link.icon}`} />
                  </div>
                  <div>
                    <div className="quick-link__label">{link.label}</div>
                    <div className="quick-link__desc">{link.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

    </div>
  );
};
