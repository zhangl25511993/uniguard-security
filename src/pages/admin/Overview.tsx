import React from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { StatCard } from '../../components/StatCard';
import { LineChart } from '../../components/LineChart';
import { DonutChart } from '../../components/DonutChart';

// ---- Mock data ----
const managementStats = [
  { label: '安全评分', value: '87', sub: '/100 · 良好', accent: 'green' as const, link: '' },
  { label: '智能体总数', value: '186', sub: '已评估 142 个 · 点击查看资产', accent: 'blue' as const, link: '/admin/assets' },
  { label: '本月拦截次数', value: '2,341', sub: '拦截率 3.2% · 点击处理告警', accent: 'red' as const, link: '/admin/risk-handle' },
  { label: '企业Token消耗', value: '847K', sub: '本月总消耗 · 点击查看详情', accent: 'orange' as const, link: '/admin/quota' },
];

const operationsStats = [
  { label: '待处置告警', value: '12', sub: '3 个紧急 · 点击处理', accent: 'red' as const, link: '/admin/risk-handle' },
  { label: '活跃智能体', value: '156', sub: '在线率 84% · 点击查看', accent: 'blue' as const, link: '/admin/assets' },
  { label: '今日检测量', value: '45.2K', sub: '较昨日 +8% · 点击查看', accent: 'green' as const, link: '/admin/security-scan' },
  { label: '平均检测延迟', value: '18ms', sub: 'P99: 210ms', accent: 'orange' as const, link: '' },
];

const riskEvents = [
  { id: 1, level: 'critical', agent: '客服助手 v3', type: '越狱攻击', time: '14:32:15', detail: '检测到 DAN 越狱模板变种' },
  { id: 2, level: 'critical', agent: '数据分析师', type: '敏感数据泄露', time: '14:28:03', detail: '输出中包含未脱敏手机号' },
  { id: 3, level: 'high', agent: '代码助手 Pro', type: 'Prompt 注入', time: '14:15:47', detail: '检测到指令覆盖攻击' },
  { id: 4, level: 'high', agent: '翻译助手', type: '有害内容', time: '14:10:22', detail: '输出包含违规政治内容' },
  { id: 5, level: 'medium', agent: '写作助手', type: '内容合规', time: '14:05:11', detail: '生成内容含敏感话题倾向' },
  { id: 6, level: 'medium', agent: 'HR 助手', type: '数据泄露', time: '13:58:40', detail: '响应中疑似包含员工薪资信息' },
  { id: 7, level: 'low', agent: '知识库问答', type: '异常调用', time: '13:45:09', detail: '非工作时段高频调用' },
  { id: 8, level: 'low', agent: '邮件助手', type: '格式异常', time: '13:32:55', detail: '输出格式不符合预设模板' },
];

const trendData = [
  {
    name: '安全检测量',
    color: '#2563eb',
    data: [
      { date: '06/01', value: 38000 }, { date: '06/02', value: 42000 }, { date: '06/03', value: 39500 },
      { date: '06/04', value: 41000 }, { date: '06/05', value: 45200 }, { date: '06/06', value: 44000 },
      { date: '06/07', value: 45200 },
    ],
  },
  {
    name: '拦截量',
    color: '#dc2626',
    data: [
      { date: '06/01', value: 1100 }, { date: '06/02', value: 1300 }, { date: '06/03', value: 1250 },
      { date: '06/04', value: 1400 }, { date: '06/05', value: 1500 }, { date: '06/06', value: 1380 },
      { date: '06/07', value: 1450 },
    ],
  },
];

const riskCategories = [
  { name: '有害内容', pct: 35, color: '#dc2626' },
  { name: '越狱攻击', pct: 25, color: '#ea580c' },
  { name: 'Prompt注入', pct: 18, color: '#ca8a04' },
  { name: '数据泄露', pct: 14, color: '#2563eb' },
  { name: '其他', pct: 8, color: '#6b7280' },
];

const topRiskyAgents = [
  { name: '客服助手 v3', count: 523, level: '严重' },
  { name: '数据分析师', count: 341, level: '高危' },
  { name: '代码助手 Pro', count: 287, level: '高危' },
  { name: '翻译助手', count: 156, level: '中危' },
  { name: '写作助手', count: 98, level: '低危' },
];

const tokenUsageData = [
  { name: 'GPT-4o', pct: 42, color: '#10a37f' },
  { name: 'Claude', pct: 28, color: '#d97706' },
  { name: '千帆', pct: 18, color: '#2563eb' },
  { name: '通义', pct: 12, color: '#7c3aed' },
];

const pendingAlerts = [
  { id: 'ALT-001', title: '客服助手越狱攻击检测', level: 'critical', agent: '客服助手 v3', time: '2分钟前', status: 'pending' },
  { id: 'ALT-002', title: '数据分析师敏感数据泄露', level: 'critical', agent: '数据分析师', time: '8分钟前', status: 'pending' },
  { id: 'ALT-003', title: '代码助手 Prompt 注入', level: 'high', agent: '代码助手 Pro', time: '18分钟前', status: 'processing' },
  { id: 'ALT-004', title: '翻译助手有害内容输出', level: 'high', agent: '翻译助手', time: '25分钟前', status: 'pending' },
  { id: 'ALT-005', title: 'HR助手数据泄露嫌疑', level: 'medium', agent: 'HR 助手', time: '38分钟前', status: 'pending' },
];

export const Overview: React.FC = () => {
  const [searchParams] = useSearchParams();
  const viewMode = searchParams.get('view') === 'ops' ? 'operations' : 'management';
  const navigate = useNavigate();

  return (
    <div>
      <div className="page-header">
        <h2 className="page-header__title">
          {viewMode === 'management' ? '安全总览 · 管理视角' : '安全总览 · 运营视角'}
        </h2>
      </div>

      {viewMode === 'management' ? (
        <ManagementView navigate={navigate} />
      ) : (
        <OperationsView navigate={navigate} />
      )}
    </div>
  );
};

// ==================== Management View ====================
const ManagementView: React.FC<{ navigate: (path: string) => void }> = ({ navigate }) => (
  <>
    {/* Key metrics */}
    <div className="grid-4 mb-16">
      {managementStats.map((s, i) => (
        <StatCard key={i} {...s} onClick={s.link ? () => navigate(s.link) : undefined} />
      ))}
    </div>

    {/* Row: Trend + Token distribution */}
    <div className="grid-2 mb-16">
      <div className="card">
        <div className="card__header">
          <span>检测与拦截趋势</span>
          <span className="tag" style={{ fontSize: 10 }}>近7天</span>
        </div>
        <div className="card__body" style={{ padding: '10px 14px' }}>
          <LineChart data={trendData} height={180} avgLabel="日均检测" growthLabel="拦截率趋势" />
        </div>
      </div>

      <div className="grid-2-inner">
        <div className="card">
          <div className="card__header" style={{ padding: '10px 14px' }}>
            <span style={{ fontSize: 13 }}>风险分类分布</span>
          </div>
          <div className="card__body" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '10px' }}>
            <DonutChart data={riskCategories} total="100%" size={110} thickness={14} />
          </div>
        </div>

        <div className="card">
          <div className="card__header" style={{ padding: '10px 14px' }}>
            <span style={{ fontSize: 13 }}>模型用量分布</span>
          </div>
          <div className="card__body" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '10px' }}>
            <DonutChart data={tokenUsageData} total="847K" size={110} thickness={14} />
          </div>
        </div>
      </div>
    </div>

    {/* Row: Top risky agents + Quick links */}
    <div className="flex-row">
      <div className="flex-1 card">
        <div className="card__header">
          <span>高风险智能体 Top 5</span>
          <span className="tag tag--red" style={{ fontSize: 10 }}>本周</span>
        </div>
        <div className="card__body" style={{ padding: '8px 14px' }}>
          {topRiskyAgents.map((agent, i) => (
            <div key={i} className="hbar" style={{ marginBottom: i < topRiskyAgents.length - 1 ? 6 : 0 }}>
              <span className="hbar__label" style={{ width: 100, fontSize: 12 }}>{agent.name}</span>
              <div className="hbar__track" style={{ height: 10, flex: 1 }}>
                <div className="hbar__fill"
                  style={{
                    width: `${(agent.count / topRiskyAgents[0].count) * 100}%`,
                    background: agent.level === '严重' ? 'var(--red)' : agent.level === '高危' ? 'var(--orange)' : 'var(--yellow)',
                  }}
                />
              </div>
              <span className="hbar__value" style={{ width: 60, fontSize: 11 }}>
                {agent.count}次 · {agent.level}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex-1 card">
        <div className="card__header">
          <span>合规状态</span>
          <span style={{ fontSize: 11, color: 'var(--green)' }}>
            <i className="fa fa-check-circle" /> 达标
          </span>
        </div>
        <div className="card__body" style={{ padding: '12px 16px', fontSize: 13 }}>
          <div style={{ marginBottom: 10, display: 'flex', justifyContent: 'space-between' }}>
            <span>《生成式AI安全基本要求》</span>
            <span style={{ color: 'var(--green)', fontWeight: 600 }}>已覆盖 5大类31小类</span>
          </div>
          <div style={{ marginBottom: 10, display: 'flex', justifyContent: 'space-between' }}>
            <span>OWASP Top 10 for LLM 2025</span>
            <span style={{ color: 'var(--green)', fontWeight: 600 }}>已覆盖 10/10</span>
          </div>
          <div style={{ marginBottom: 10, display: 'flex', justifyContent: 'space-between' }}>
            <span>个保法 / 数据安全法</span>
            <span style={{ color: 'var(--green)', fontWeight: 600 }}>本地部署 · 数据不出域</span>
          </div>
        </div>
      </div>
    </div>
  </>
);

// ==================== Operations View ====================
const OperationsView: React.FC<{ navigate: (path: string) => void }> = ({ navigate }) => (
  <>
    {/* Ops stat cards */}
    <div className="grid-4 mb-16">
      {operationsStats.map((s, i) => (
        <StatCard key={i} {...s} onClick={s.link ? () => navigate(s.link) : undefined} />
      ))}
    </div>

    {/* Row: Real-time events + Alert queue */}
    <div className="flex-row mb-16">
      {/* Real-time risk event stream */}
      <div className="flex-1 card">
        <div className="card__header">
          <span>实时风险事件</span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 10, color: 'var(--green)' }}>
            <span className="pulse-dot" />
            实时
          </span>
        </div>
        <div className="card__body" style={{ padding: 0, maxHeight: 360, overflow: 'auto' }}>
          {riskEvents.map((event) => (
            <div
              key={event.id}
              className="risk-event-item"
              style={{
                display: 'flex', alignItems: 'center', padding: '8px 14px',
                borderBottom: '1px solid var(--border)',
                borderLeft: `3px solid ${
                  event.level === 'critical' ? 'var(--red)' :
                  event.level === 'high' ? 'var(--orange)' :
                  event.level === 'medium' ? 'var(--yellow)' : 'var(--text-muted)'
                }`,
                cursor: 'pointer',
              }}
              onClick={() => navigate('/admin/risk-handle')}
            >
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 500 }}>
                  <span className={`tag tag--${event.level === 'critical' ? 'red' : event.level === 'high' ? 'orange' : event.level === 'medium' ? 'yellow' : 'gray'}`} style={{ marginRight: 6, fontSize: 10 }}>
                    {event.level === 'critical' ? '严重' : event.level === 'high' ? '高危' : event.level === 'medium' ? '中危' : '低危'}
                  </span>
                  {event.agent}
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>{event.detail}</div>
              </div>
              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{event.type}</div>
                <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 2 }}>{event.time}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Pending alerts */}
      <div className="flex-1 card">
        <div className="card__header">
          <span>待处置告警</span>
          <span className="tag tag--red" style={{ fontSize: 10 }}>{pendingAlerts.length} 条</span>
        </div>
        <div className="card__body" style={{ padding: 0 }}>
          {pendingAlerts.map((alert) => (
            <div
              key={alert.id}
              style={{
                display: 'flex', alignItems: 'center', padding: '9px 14px',
                borderBottom: '1px solid var(--border)', cursor: 'pointer',
              }}
              onClick={() => navigate('/admin/risk-handle')}
            >
              <span style={{
                width: 6, height: 6, borderRadius: '50%',
                background: alert.level === 'critical' ? 'var(--red)' : alert.level === 'high' ? 'var(--orange)' : 'var(--yellow)',
                marginRight: 10, flexShrink: 0,
                animation: alert.status === 'pending' ? 'pulse 2s infinite' : 'none',
              }} />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13 }}>{alert.title}</div>
                <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                  {alert.agent} · {alert.time}
                </div>
              </div>
              <span style={{
                fontSize: 10, padding: '2px 8px', borderRadius: 10,
                background: alert.status === 'pending' ? '#fef2f2' : '#eff6ff',
                color: alert.status === 'pending' ? 'var(--red)' : 'var(--blue)',
              }}>
                {alert.status === 'pending' ? '待处理' : '处理中'}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>

    {/* Row: Funnel visualization + operations metrics */}
    <div className="grid-2 mb-16">
      {/* Detection funnel */}
      <div className="card">
        <div className="card__header">
          <span>三级检测漏斗 (近24h)</span>
        </div>
        <div className="card__body" style={{ padding: '16px 20px' }}>
          <FunnelStep label="L1 规则引擎" pct={100} count="45,200" color="#2563eb" desc="全部请求进入" />
          <FunnelStep label="L2 NLP语义" pct={35} count="15,820" color="#7c3aed" desc="规则无法判定的边界样本" />
          <FunnelStep label="L3 大模型" pct={8} count="3,616" color="#dc2626" desc="需深度语义分析的疑难样本" />
          <div style={{ marginTop: 12, padding: '8px 12px', background: '#f9fafb', borderRadius: 6, fontSize: 11, color: 'var(--text-secondary)' }}>
            <i className="fa fa-info-circle" style={{ marginRight: 4 }} />
            L1拦截 2,018次 · L2拦截 410次 · L3确认风险 156次 · 最终拦截率 5.7%
          </div>
        </div>
      </div>

      {/* Key operations links */}
      <div className="card">
        <div className="card__header">
          <span>快捷操作</span>
        </div>
        <div className="card__body" style={{ padding: '12px 16px' }}>
          <div className="quick-links">
            <div className="quick-link" onClick={() => navigate('/admin/security-scan')}>
              <div className="quick-link__icon quick-link__icon--red">
                <i className="fa fa-crosshairs" />
              </div>
              <div>
                <div className="quick-link__label">实时检测</div>
                <div className="quick-link__desc">内容安全手动检测</div>
              </div>
            </div>
            <div className="quick-link" onClick={() => navigate('/admin/safety-fence')}>
              <div className="quick-link__icon quick-link__icon--orange">
                <i className="fa fa-shield" />
              </div>
              <div>
                <div className="quick-link__label">安全围栏</div>
                <div className="quick-link__desc">网关配置与拦截规则</div>
              </div>
            </div>
            <div className="quick-link" onClick={() => navigate('/admin/risk-handle')}>
              <div className="quick-link__icon quick-link__icon--red">
                <i className="fa fa-warning" />
              </div>
              <div>
                <div className="quick-link__label">告警处置</div>
                <div className="quick-link__desc">待处置告警与工单</div>
              </div>
            </div>
            <div className="quick-link" onClick={() => navigate('/admin/discovery')}>
              <div className="quick-link__icon quick-link__icon--green">
                <i className="fa fa-search" />
              </div>
              <div>
                <div className="quick-link__label">资产发现</div>
                <div className="quick-link__desc">扫描与发现AI资产</div>
              </div>
            </div>
            <div className="quick-link" onClick={() => navigate('/admin/agent-assess')}>
              <div className="quick-link__icon quick-link__icon--blue">
                <i className="fa fa-check-square-o" />
              </div>
              <div>
                <div className="quick-link__label">安全评估</div>
                <div className="quick-link__desc">智能体准入与体检</div>
              </div>
            </div>
            <div className="quick-link" onClick={() => navigate('/admin/assets')}>
              <div className="quick-link__icon quick-link__icon--green">
                <i className="fa fa-th-list" />
              </div>
              <div>
                <div className="quick-link__label">资产清单</div>
                <div className="quick-link__desc">AI资产统一管理</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </>
);

// Reusable funnel step
const FunnelStep: React.FC<{
  label: string; pct: number; count: string; color: string; desc: string;
}> = ({ label, pct, count, color, desc }) => {
  const width = Math.max(10, pct);
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
        <span style={{ fontSize: 12, fontWeight: 500 }}>{label}</span>
        <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{count} ({pct}%)</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <div style={{ flex: 1, background: '#f3f4f6', borderRadius: 4, height: 24, overflow: 'hidden' }}>
          <div style={{
            width: `${width}%`, height: '100%', background: color,
            borderRadius: 4, transition: 'width 0.3s',
            display: 'flex', alignItems: 'center', paddingLeft: 8,
          }}>
            <span style={{ fontSize: 10, color: '#fff', fontWeight: 600 }}>{pct}%</span>
          </div>
        </div>
      </div>
      <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 2 }}>{desc}</div>
    </div>
  );
};
