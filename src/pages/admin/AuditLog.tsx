import React, { useState, useEffect } from 'react';
import { StatCard } from '../../components/StatCard';
import { ProgressBar } from '../../components/ProgressBar';
import { getAuditLogs } from '../../api/admin';
import { auditStats, modelEfficiencies, deptUsages, auditLogs as mockAuditLogs } from '../../data/mock';

interface AuditLogItem {
  id?: number;
  time: string;
  operator: string;
  type: string;
  typeColor?: string;
  detail: string;
  target?: string;
  result?: string;
  ip?: string;
}

const typeColors: Record<string, string> = {
  '冻结': '#ef4444',
  '冻结Key': '#ef4444',
  '告警触发': '#ea580c',
  '分配Key': '#dc2626',
  '配额调整': '#16a34a',
  '新增用户': '#dc2626',
  '创建': '#dc2626',
  '更新': '#16a34a',
  '删除': '#ef4444',
  '撤销': '#ef4444',
  '登录': '#2563eb',
  '导出': '#7c3aed',
};

function getTypeColor(type: string): string {
  for (const [key, color] of Object.entries(typeColors)) {
    if (type.includes(key)) return color;
  }
  return '#6b7280';
}

// ---- Mock correlation groups ----
interface CorrelationGroup {
  id: string;
  title: string;
  events: AuditLogItem[];
  risk: 'high' | 'medium' | 'low';
  summary: string;
}

const mockCorrelations: CorrelationGroup[] = [
  {
    id: 'CORR-001', title: '异常高频调用链', risk: 'high',
    events: [
      { time: '12:35', operator: '赵强', type: 'API调用', detail: '1小时内请求 1,247 次 (超阈值 1,000)', target: 'DeepSeek-V3', ip: '10.0.3.45' },
      { time: '12:36', operator: '系统', type: '告警触发', detail: '单Token高频告警 — sk-ds...9p2q', target: 'DeepSeek-V3', ip: '10.0.3.45' },
      { time: '12:38', operator: '管理员·周文', type: '冻结Key', detail: '冻结 sk-ds...9p2q（赵强·DeepSeek）', target: '赵强', ip: '10.0.3.45' },
    ],
    summary: '同一Token 1小时内请求超1000次，系统自动告警后管理员手动冻结。建议排查是否为自动化脚本异常。',
  },
  {
    id: 'CORR-002', title: '数据泄露风险事件', risk: 'high',
    events: [
      { time: '10:15', operator: '李明', type: 'API调用', detail: '响应内容包含疑似身份证号 (L3检测)', target: 'Qwen-Max', ip: '10.0.5.22' },
      { time: '10:16', operator: '系统', type: '告警触发', detail: 'L3数据泄露告警 — 检测到PII泄露', target: 'Qwen-Max', ip: '10.0.5.22' },
      { time: '10:20', operator: '系统', type: '自动冻结', detail: '自动冻结 sk-qw...a3f1（李明·Qwen）待人工复核', target: '李明', ip: '10.0.5.22' },
      { time: '10:45', operator: '管理员·周文', type: '解冻Key', detail: '复核后确认误报，解冻 sk-qw...a3f1', target: '李明', ip: '10.0.5.22' },
    ],
    summary: 'L3检测到响应含疑似身份证号，自动冻结后人工复核确认为测试数据，已解冻。需优化PII检测规则减少误报。',
  },
  {
    id: 'CORR-003', title: '批量Key分发操作', risk: 'low',
    events: [
      { time: '09:00', operator: '管理员·周文', type: '登录', detail: '管理员登录系统', target: '—', ip: '10.0.1.1' },
      { time: '09:15', operator: '管理员·周文', type: '新增用户', detail: '新员工刘洋入职，创建账号', target: '刘洋', ip: '10.0.1.1' },
      { time: '09:16', operator: '管理员·周文', type: '分配Key', detail: '为研发部3人分配 DeepSeek 小 Key', target: '研发部', ip: '10.0.1.1' },
      { time: '09:17', operator: '管理员·周文', type: '配额调整', detail: '张伟的 Qwen 配额提升至 500K/日', target: '张伟', ip: '10.0.1.1' },
    ],
    summary: '管理员在新员工入职后集中完成Key分配和配额调整，操作链条正常。',
  },
];

// ---- Mock appeal records ----
interface AppealRecord {
  id: string;
  alertId: string;
  applicant: string;
  dept: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  handler?: string;
  handlerNote?: string;
  handledAt?: string;
}

const mockAppeals: AppealRecord[] = [
  { id: 'APP-001', alertId: 'ALT-20260607-0015', applicant: '李明', dept: '数据平台部', reason: 'PII检测误报：响应内容为测试数据，非真实用户信息', status: 'approved', createdAt: '2026-06-07 10:30', handler: '周文', handlerNote: '经核实确为测试数据，已解冻并加入白名单', handledAt: '2026-06-07 10:45' },
  { id: 'APP-002', alertId: 'ALT-20260607-0028', applicant: '陈静', dept: '市场部', reason: '高频调用为批量生成营销文案的正常业务需求', status: 'pending', createdAt: '2026-06-07 13:20' },
  { id: 'APP-003', alertId: 'ALT-20260606-0042', applicant: '王芳', dept: '研发中心', reason: '代码中SQL片段被误判为注入攻击', status: 'rejected', createdAt: '2026-06-06 15:10', handler: '周文', handlerNote: '确认为SQL注入测试代码，非误报，建议使用参数化查询', handledAt: '2026-06-06 16:00' },
  { id: 'APP-004', alertId: 'ALT-20260607-0031', applicant: '张伟', dept: '客户服务部', reason: '客户提供的身份证号用于实名认证场景，非泄露', status: 'pending', createdAt: '2026-06-07 14:05' },
];

export const AuditLog: React.FC = () => {
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<'logs' | 'correlation' | 'appeals'>('logs');
  const [filterType, setFilterType] = useState('全部');
  const [appeals, setAppeals] = useState<AppealRecord[]>(mockAppeals);

  const loadLogs = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getAuditLogs();
      if (Array.isArray(data) && data.length > 0) {
        setLogs(data);
      } else {
        setLogs(mockAuditLogs); // fallback to mock data
      }
    } catch {
      setLogs(mockAuditLogs);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, []);

  const filteredLogs = filterType === '全部' ? logs : logs.filter(l => l.type === filterType);
  const logTypes = ['全部', ...new Set(logs.map(l => l.type))];

  const handleAppealAction = (id: string, action: 'approved' | 'rejected') => {
    setAppeals(prev => prev.map(a => a.id === id ? {
      ...a, status: action, handler: '周文', handledAt: new Date().toLocaleString('zh-CN'),
      handlerNote: action === 'approved' ? '申诉通过，已解除处置' : '申诉驳回，维持原处置',
    } : a));
  };

  return (
    <div>
      {error && (
        <div style={{ background: '#fef2f2', color: '#dc2626', padding: '10px 16px', borderRadius: 6, marginBottom: 16, fontSize: 13 }}>
          {error}
          <button style={{ marginLeft: 12, background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: 12 }}
            onClick={() => setError('')}>关闭</button>
        </div>
      )}

      <div className="flex-row mb-16" style={{ alignItems: 'center' }}>
        <select className="form-select"><option>最近 7 天</option></select>
        <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>2026/06/01 — 2026/06/07</span>
        <span style={{ flex: 1 }} />
        <button className="btn btn--outline">导出报告</button>
      </div>

      <div className="grid-4 mb-16">
        {auditStats.map((s, i) => (
          <StatCard key={i} {...s} />
        ))}
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 16 }}>
        {[
          { key: 'logs', label: '操作日志', icon: 'fa-list' },
          { key: 'correlation', label: '关联分析', icon: 'fa-link' },
          { key: 'appeals', label: '申诉管理', icon: 'fa-gavel' },
        ].map(tab => (
          <button
            key={tab.key}
            className={`role-switcher__btn${activeTab === tab.key ? ' role-switcher__btn--active' : ''}`}
            onClick={() => setActiveTab(tab.key as any)}
            style={{ fontSize: 13, padding: '5px 16px' }}
          >
            <i className={`fa ${tab.icon}`} style={{ marginRight: 4 }} />{tab.label}
            {tab.key === 'appeals' && (
              <span style={{
                marginLeft: 4, padding: '1px 6px', borderRadius: 8, fontSize: 10,
                background: appeals.filter(a => a.status === 'pending').length > 0 ? '#fecaca' : '#e5e7eb',
                color: appeals.filter(a => a.status === 'pending').length > 0 ? '#dc2626' : '#6b7280',
              }}>
                {appeals.filter(a => a.status === 'pending').length}
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="flex-row">
        <div className="flex-13 card">
          <div className="card__header">
            <span>{activeTab === 'logs' ? '完整操作日志' : activeTab === 'correlation' ? '事件关联分析' : '申诉工单管理'}</span>
            {activeTab === 'logs' && (
              <div style={{ display: 'flex', gap: 6 }}>
                {logTypes.slice(0, 6).map(t => (
                  <button
                    key={t}
                    className="role-switcher__btn"
                    style={{ fontSize: 10, padding: '2px 8px', background: filterType === t ? 'var(--primary-light)' : undefined, color: filterType === t ? 'var(--primary)' : undefined }}
                    onClick={() => setFilterType(t)}
                  >{t}</button>
                ))}
              </div>
            )}
          </div>

          {loading ? (
            <div className="card__body" style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>加载中...</div>
          ) : activeTab === 'logs' ? (
            /* ---- Logs Table ---- */
            <table className="data-table">
              <thead>
                <tr>
                  <th>时间</th><th>操作人</th><th>操作类型</th><th>目标</th><th>详情</th><th>结果</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.map((log, i) => {
                  const color = log.typeColor || getTypeColor(log.type);
                  return (
                    <tr key={log.id || i}>
                      <td style={{ color: 'var(--text-muted)', fontSize: 12 }}>{log.time}</td>
                      <td style={{ fontSize: 12 }}>{log.operator}</td>
                      <td>
                        <span className="risk-badge" style={{ background: color + '1a', color, fontSize: 11 }}>
                          {log.type}
                        </span>
                      </td>
                      <td style={{ fontSize: 12, color: '#374151' }}>{log.target || '—'}</td>
                      <td style={{ fontSize: 11, color: '#475569' }}>{log.detail}</td>
                      <td style={{ fontSize: 11 }}>
                        <span style={{ color: log.result === '失败' ? 'var(--red)' : 'var(--green)' }}>
                          {log.result || '成功'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
                {filteredLogs.length === 0 && (
                  <tr><td colSpan={6} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>暂无审计日志</td></tr>
                )}
              </tbody>
            </table>
          ) : activeTab === 'correlation' ? (
            /* ---- Correlation Analysis ---- */
            <div className="card__body" style={{ padding: '10px 14px' }}>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 12 }}>
                <i className="fa fa-info-circle" style={{ marginRight: 4 }} />
                自动关联相关审计事件，按时间线和因果关系聚合，帮助快速溯源和定位安全事件根因。
              </div>
              {mockCorrelations.map(corr => (
                <div key={corr.id} style={{
                  padding: '12px 14px', marginBottom: 10,
                  background: corr.risk === 'high' ? '#fef2f2' : corr.risk === 'medium' ? '#fffbeb' : '#f9fafb',
                  borderRadius: 8, border: `1px solid ${corr.risk === 'high' ? '#fecaca' : corr.risk === 'medium' ? '#fde68a' : '#e5e7eb'}`,
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <span style={{ fontWeight: 600, fontSize: 13, color: '#111827' }}>
                      <i className={`fa fa-${corr.risk === 'high' ? 'exclamation-triangle' : corr.risk === 'medium' ? 'exclamation-circle' : 'info-circle'}`}
                        style={{ marginRight: 6, color: corr.risk === 'high' ? 'var(--red)' : corr.risk === 'medium' ? 'var(--orange)' : 'var(--green)' }} />
                      {corr.title}
                    </span>
                    <span style={{
                      fontSize: 10, padding: '2px 8px', borderRadius: 8,
                      background: corr.risk === 'high' ? '#fecaca' : corr.risk === 'medium' ? '#fde68a' : '#dcfce7',
                      color: corr.risk === 'high' ? '#991b1b' : corr.risk === 'medium' ? '#92400e' : '#166534',
                      fontWeight: 500,
                    }}>
                      {corr.risk === 'high' ? '高风险' : corr.risk === 'medium' ? '中风险' : '低风险'}
                    </span>
                  </div>

                  {/* Event timeline */}
                  <div style={{ marginBottom: 8 }}>
                    {corr.events.map((ev, j) => (
                      <div key={j} style={{
                        display: 'flex', alignItems: 'flex-start', gap: 10, padding: '4px 0',
                        borderLeft: '2px solid #d1d5db', marginLeft: 6, paddingLeft: 14,
                        position: 'relative',
                      }}>
                        <span style={{
                          position: 'absolute', left: -5, top: 9,
                          width: 8, height: 8, borderRadius: '50%',
                          background: getTypeColor(ev.type),
                        }} />
                        <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'monospace', minWidth: 44 }}>{ev.time}</span>
                        <span style={{ fontSize: 11, fontWeight: 500 }}>{ev.operator}</span>
                        <span className="risk-badge" style={{
                          background: getTypeColor(ev.type) + '1a', color: getTypeColor(ev.type),
                          fontSize: 10, padding: '1px 6px',
                        }}>{ev.type}</span>
                        <span style={{ fontSize: 11, color: '#475569', flex: 1 }}>{ev.detail}</span>
                      </div>
                    ))}
                  </div>

                  {/* Summary */}
                  <div style={{
                    padding: '8px 12px', background: '#fff', borderRadius: 6,
                    fontSize: 11, color: '#374151', lineHeight: 1.6,
                  }}>
                    <i className="fa fa-lightbulb-o" style={{ marginRight: 4, color: '#2563eb' }} />
                    <strong>分析：</strong>{corr.summary}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            /* ---- Appeal Management ---- */
            <div className="card__body" style={{ padding: '10px 14px' }}>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 12 }}>
                <i className="fa fa-info-circle" style={{ marginRight: 4 }} />
                用户可对系统自动处置（冻结、限流等）发起申诉，管理员审核后可解除或维持处置。
              </div>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>申诉ID</th><th>关联告警</th><th>申请人</th><th>部门</th><th>申诉原因</th><th>提交时间</th><th>状态</th><th>处理人</th><th>处理意见</th><th>操作</th>
                  </tr>
                </thead>
                <tbody>
                  {appeals.map(a => (
                    <tr key={a.id}>
                      <td style={{ fontFamily: 'monospace', fontSize: 11 }}>{a.id}</td>
                      <td style={{ fontFamily: 'monospace', fontSize: 10, color: 'var(--text-secondary)' }}>{a.alertId}</td>
                      <td style={{ fontSize: 12 }}>{a.applicant}</td>
                      <td style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{a.dept}</td>
                      <td style={{ fontSize: 11, maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {a.reason}
                      </td>
                      <td style={{ fontSize: 11 }}>{a.createdAt}</td>
                      <td>
                        <span style={{
                          fontSize: 10, padding: '2px 8px', borderRadius: 8, fontWeight: 500,
                          background: a.status === 'pending' ? '#fef3c7' : a.status === 'approved' ? '#dcfce7' : '#fecaca',
                          color: a.status === 'pending' ? '#92400e' : a.status === 'approved' ? '#166534' : '#991b1b',
                        }}>
                          {a.status === 'pending' ? '待处理' : a.status === 'approved' ? '已通过' : '已驳回'}
                        </span>
                      </td>
                      <td style={{ fontSize: 12 }}>{a.handler || '—'}</td>
                      <td style={{ fontSize: 11, maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--text-secondary)' }}>
                        {a.handlerNote || '—'}
                      </td>
                      <td>
                        {a.status === 'pending' ? (
                          <div style={{ display: 'flex', gap: 4 }}>
                            <button
                              className="btn btn--outline"
                              style={{ fontSize: 10, padding: '2px 8px', color: 'var(--green)' }}
                              onClick={() => handleAppealAction(a.id, 'approved')}
                            >通过</button>
                            <button
                              className="btn btn--outline"
                              style={{ fontSize: 10, padding: '2px 8px', color: 'var(--red)' }}
                              onClick={() => handleAppealAction(a.id, 'rejected')}
                            >驳回</button>
                          </div>
                        ) : (
                          <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                            {a.handledAt ? new Date(a.handledAt).toLocaleString('zh-CN').slice(5) : '—'}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="flex-07 flex-col">
          <div className="card">
            <div className="card__header">模型使用效益</div>
            <div className="card__body flex-col" style={{ gap: 10 }}>
              {modelEfficiencies.map((m, i) => (
                <div key={i}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 4 }}>
                    <span style={{ color: '#475569' }}>{m.name}</span>
                    <span style={{ color: m.rate > 60 ? 'var(--green)' : 'var(--orange-dark)' }}>利用率 {m.rate}%</span>
                  </div>
                  <ProgressBar pct={m.rate} color={m.color} showLabel={false} />
                </div>
              ))}
              <div className="insight-tip">
                MiniMax 和 豆包 利用率偏低，建议检查分配的团队是否有实际需求
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card__header">部门用量对比</div>
            <div className="card__body">
              <div className="chart-bar-group" style={{ height: 80 }}>
                {deptUsages.map((d, i) => (
                  <div className="chart-bar" key={i}>
                    <div className="chart-bar__bar" style={{ height: `${d.value}%`, background: ['#dc2626', '#ef4444', '#f87171', '#fca5a5'][i] }} />
                    <div className="chart-bar__label">{d.name}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
