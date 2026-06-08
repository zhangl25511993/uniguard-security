import React, { useState } from 'react';

// ---- Mock data ----
const fenceConfig = {
  runMode: 'alert' as 'alert' | 'block', // 告警模式 / 阻断模式
  gatewayUrl: 'https://gateway.corp.com',
  gatewayType: 'Nginx (反向代理)',
  status: 'active',
  uptime: '15天 3小时',
  blacklistCount: 8,
};

// Dual pipeline stats
const inlineEngine = {
  status: 'active',
  qps: 1250,
  todayTotal: 45200,
  todayBlocked: 2018,
  avgLatency: '0.8ms',
  cpuPct: 12,
};

const bypassEngine = {
  status: 'active',
  qps: 380,
  todayTotal: 15820,
  todayAlerted: 566,
  avgLatency: '180ms',
  cpuPct: 34,
};

const blacklist = [
  { id: 'BL-001', agent: '第三方爬虫助手', reason: '高频越狱攻击', addedBy: '张伟', addedAt: '2026-06-07 10:30', expireAt: '永久' },
  { id: 'BL-002', agent: '数据导出工具 v2', reason: '敏感数据批量泄露', addedBy: '李明', addedAt: '2026-06-06 15:20', expireAt: '2026-07-06' },
  { id: 'BL-003', agent: '外部知识库插件', reason: 'Prompt注入攻击源', addedBy: '系统自动', addedAt: '2026-06-05 09:00', expireAt: '永久' },
];

const interceptionRules = [
  { id: 'R-001', name: '有害内容拦截', category: '内容安全', threshold: 'High', action: '阻断', status: 'enabled', hitCount: 1023 },
  { id: 'R-002', name: '越狱攻击检测', category: '攻击检测', threshold: 'Critical + High', action: '阻断', status: 'enabled', hitCount: 567 },
  { id: 'R-003', name: 'Prompt注入', category: '攻击检测', threshold: 'Critical + High', action: '阻断', status: 'enabled', hitCount: 312 },
  { id: 'R-004', name: '敏感数据泄露', category: '数据安全', threshold: 'High', action: '阻断+脱敏', status: 'enabled', hitCount: 89 },
  { id: 'R-005', name: '异常流量检测', category: '流量安全', threshold: 'Medium', action: '告警', status: 'enabled', hitCount: 234 },
  { id: 'R-006', name: '内容合规检查', category: '内容安全', threshold: 'Medium', action: '告警', status: 'enabled', hitCount: 567 },
];

export const SafetyFence: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'monitor' | 'rules' | 'blacklist'>('monitor');
  const [runMode, setRunMode] = useState(fenceConfig.runMode);

  const totalBlocked = inlineEngine.todayBlocked;
  const totalPassed = inlineEngine.todayTotal - inlineEngine.todayBlocked;

  return (
    <div>
      <div className="page-header" style={{ flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: '#374151' }}>
            <i className="fa fa-sliders" style={{ marginRight: 6, color: 'var(--primary)' }} />运行模式
          </span>
          <div style={{
            display: 'flex', alignItems: 'center',
            background: '#f3f4f6', borderRadius: 20, padding: 3,
          }}>
            <button
              onClick={() => setRunMode('alert')}
              style={{
                padding: '6px 18px', borderRadius: 18, border: 'none', cursor: 'pointer',
                fontSize: 13, fontWeight: runMode === 'alert' ? 600 : 400,
                background: runMode === 'alert' ? '#fef7c3' : 'transparent',
                color: runMode === 'alert' ? '#a16207' : '#6b7280',
                transition: 'all 0.2s',
              }}
            >
              <i className="fa fa-bell" style={{ marginRight: 5 }} />告警
            </button>
            <button
              onClick={() => setRunMode('block')}
              style={{
                padding: '6px 18px', borderRadius: 18, border: 'none', cursor: 'pointer',
                fontSize: 13, fontWeight: runMode === 'block' ? 600 : 400,
                background: runMode === 'block' ? '#fee2e2' : 'transparent',
                color: runMode === 'block' ? '#dc2626' : '#6b7280',
                transition: 'all 0.2s',
              }}
            >
              <i className="fa fa-shield" style={{ marginRight: 5 }} />阻断
            </button>
          </div>
        </div>
        <span style={{
          fontSize: 11, color: runMode === 'alert' ? '#a16207' : '#dc2626',
          background: runMode === 'alert' ? '#fef7c3' : '#fee2e2',
          padding: '4px 10px', borderRadius: 10,
        }}>
          {runMode === 'alert' ? '只审计不拦截' : '违规请求直接拦截'}
        </span>
      </div>

      {/* Run mode explanation */}
      <div style={{
        display: 'flex', gap: 12, marginBottom: 16,
        padding: '12px 14px', borderRadius: 8,
        background: runMode === 'alert' ? '#fffbeb' : '#fef2f2',
        border: `1px solid ${runMode === 'alert' ? '#fde68a' : '#fecaca'}`,
        fontSize: 12, color: runMode === 'alert' ? '#92400e' : '#991b1b',
      }}>
        <i className="fa fa-info-circle" style={{ marginTop: 1, flexShrink: 0 }} />
        <span>
          {runMode === 'alert'
            ? '告警模式：所有检测结果仅记录和告警，不对业务请求做拦截。适合观察期和误报调优阶段。'
            : '阻断模式：审计不通过的请求直接拦截。切换前请确认误报率已达标，避免影响正常业务。'
          }
        </span>
      </div>

      {/* Status overview */}
      <div className="grid-4 mb-16">
        <div className="stat-card">
          <div className="stat-card__label">今日总请求</div>
          <div className="stat-card__value" style={{ fontSize: 20 }}>
            {inlineEngine.todayTotal.toLocaleString()}
          </div>
          <div className="stat-card__sub">QPS: {inlineEngine.qps}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__label">今日拦截/放行</div>
          <div className="stat-card__value" style={{ fontSize: 20 }}>
            <span style={{ color: 'var(--red)' }}>{totalBlocked.toLocaleString()}</span>
            <span style={{ color: 'var(--text-muted)', fontSize: 14 }}> / </span>
            <span style={{ color: 'var(--green)' }}>{totalPassed.toLocaleString()}</span>
          </div>
          <div className="stat-card__sub">拦截率 {(totalBlocked / inlineEngine.todayTotal * 100).toFixed(1)}%</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__label">运行状态</div>
          <div className="stat-card__value" style={{ color: 'var(--green)', fontSize: 18 }}>
            <span className="pulse-dot" style={{ marginRight: 6 }} />
            正常运行
          </div>
          <div className="stat-card__sub">已运行 {fenceConfig.uptime}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__label">黑名单</div>
          <div className="stat-card__value" style={{ color: 'var(--red)', fontSize: 18 }}>{fenceConfig.blacklistCount}</div>
          <div className="stat-card__sub">个智能体/端点被拉黑</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="card">
        <div className="card__header" style={{ padding: '0' }}>
          <div style={{ display: 'flex', borderBottom: '1px solid var(--border)' }}>
            <TabBtn active={activeTab === 'monitor'} onClick={() => setActiveTab('monitor')} icon="fa-tachometer" label="运行监控" />
            <TabBtn active={activeTab === 'rules'} onClick={() => setActiveTab('rules')} icon="fa-filter" label="拦截规则" />
            <TabBtn active={activeTab === 'blacklist'} onClick={() => setActiveTab('blacklist')} icon="fa-ban" label={`黑名单 (${blacklist.length})`} />
          </div>
        </div>

        <div className="card__body" style={{ padding: '16px' }}>
          {activeTab === 'monitor' && <MonitorTab inline={inlineEngine} bypass={bypassEngine} runMode={runMode} />}
          {activeTab === 'rules' && <RulesTab rules={interceptionRules} />}
          {activeTab === 'blacklist' && <BlacklistTab blacklist={blacklist} />}
        </div>
      </div>

      {/* Gateway config — compact, at bottom */}
      <div className="card mt-16">
        <div className="card__header">
          <span>网关对接配置</span>
          <button className="btn btn--outline" style={{ fontSize: 11, padding: '3px 10px' }}>修改配置</button>
        </div>
        <div className="card__body" style={{ padding: '12px 16px' }}>
          <div style={{ display: 'flex', gap: 32, fontSize: 13 }}>
            <div>
              <span style={{ color: 'var(--text-secondary)', marginRight: 8 }}>网关地址:</span>
              <span style={{ fontFamily: 'monospace' }}>{fenceConfig.gatewayUrl}</span>
            </div>
            <div>
              <span style={{ color: 'var(--text-secondary)', marginRight: 8 }}>网关类型:</span>
              <span>{fenceConfig.gatewayType}</span>
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', flex: 1, textAlign: 'right' }}>
              支持 Nginx (auth_request) · Envoy (ext_authz) · Kong · APISIX
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ==================== Monitor Tab ====================
const MonitorTab: React.FC<{
  inline: typeof inlineEngine;
  bypass: typeof bypassEngine;
  runMode: string;
}> = ({ inline, bypass, runMode }) => (
  <div>
    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 12 }}>
      <i className="fa fa-info-circle" style={{ marginRight: 4 }} />
      告警记录 (L1) 实时拦截 + 拦截记录 (L2+L3) 深度审计，两条链路互补运行
    </div>

    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
      {/* Inline Engine */}
      <div style={{
        border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden',
      }}>
        <div style={{
          padding: '10px 14px', background: '#eff6ff',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <span style={{ fontWeight: 600, fontSize: 13, color: '#1e40af' }}>
            <i className="fa fa-bolt" style={{ marginRight: 6 }} />告警记录 (Inline L1)
          </span>
          <span style={{
            fontSize: 10, padding: '2px 8px', borderRadius: 8,
            background: inline.status === 'active' ? '#dcfce7' : '#fee2e2',
            color: inline.status === 'active' ? '#166534' : '#991b1b',
          }}>
            <span className="pulse-dot" style={{ marginRight: 3 }} />运行中
          </span>
        </div>
        <div style={{ padding: '14px' }}>
          <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginBottom: 10 }}>
            L1 规则引擎 · 毫秒级决策 · {runMode === 'block' ? '实时拦截' : '仅审计记录'}
          </div>
          <div className="grid-2" style={{ gap: 10 }}>
            <PipeStat label="今日处理" value={inline.todayTotal.toLocaleString()} />
            <PipeStat label="实时 QPS" value={inline.qps.toLocaleString()} />
            <PipeStat label="拦截数" value={inline.todayBlocked.toLocaleString()} color="var(--red)" />
            <PipeStat label="平均延迟" value={inline.avgLatency} color="var(--green)" />
          </div>
          <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>CPU</span>
            <div style={{ flex: 1, background: '#f3f4f6', borderRadius: 4, height: 4 }}>
              <div style={{
                width: `${inline.cpuPct}%`, height: '100%',
                background: inline.cpuPct > 50 ? 'var(--orange)' : 'var(--green)',
                borderRadius: 4,
              }} />
            </div>
            <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>{inline.cpuPct}%</span>
          </div>
        </div>
      </div>

      {/* Bypass Engine */}
      <div style={{
        border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden',
      }}>
        <div style={{
          padding: '10px 14px', background: '#f5f3ff',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <span style={{ fontWeight: 600, fontSize: 13, color: '#6d28d9' }}>
            <i className="fa fa-eye" style={{ marginRight: 6 }} />拦截记录 (Bypass L2+L3)
          </span>
          <span style={{
            fontSize: 10, padding: '2px 8px', borderRadius: 8,
            background: bypass.status === 'active' ? '#dcfce7' : '#fee2e2',
            color: bypass.status === 'active' ? '#166534' : '#991b1b',
          }}>
            <span className="pulse-dot" style={{ marginRight: 3 }} />运行中
          </span>
        </div>
        <div style={{ padding: '14px' }}>
          <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginBottom: 10 }}>
            L2 语义分析 + L3 大模型深度审 · 秒级 · 告警/取证
          </div>
          <div className="grid-2" style={{ gap: 10 }}>
            <PipeStat label="今日审计" value={bypass.todayTotal.toLocaleString()} />
            <PipeStat label="实时 QPS" value={bypass.qps.toLocaleString()} />
            <PipeStat label="告警数" value={bypass.todayAlerted.toLocaleString()} color="var(--orange)" />
            <PipeStat label="平均延迟" value={bypass.avgLatency} color="var(--blue)" />
          </div>
          <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>CPU</span>
            <div style={{ flex: 1, background: '#f3f4f6', borderRadius: 4, height: 4 }}>
              <div style={{
                width: `${bypass.cpuPct}%`, height: '100%',
                background: bypass.cpuPct > 50 ? 'var(--orange)' : 'var(--green)',
                borderRadius: 4,
              }} />
            </div>
            <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>{bypass.cpuPct}%</span>
          </div>
        </div>
      </div>
    </div>

    {/* Architecture diagram */}
    <div style={{
      marginTop: 16, padding: '14px 16px',
      background: '#f9fafb', borderRadius: 8, border: '1px solid var(--border)',
    }}>
      <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 10, color: 'var(--text-secondary)' }}>
        <i className="fa fa-sitemap" style={{ marginRight: 4 }} />数据流架构
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11 }}>
        <span style={{
          padding: '4px 10px', background: '#e5e7eb', borderRadius: 4, fontWeight: 500,
        }}>请求流量</span>
        <span style={{ color: 'var(--text-muted)' }}>→</span>
        <span style={{
          padding: '4px 10px', background: '#dbeafe', borderRadius: 4, fontWeight: 500,
          color: '#1e40af',
        }}>L1 规则实时拦截 ({'<1ms'})</span>
        <span style={{ color: 'var(--text-muted)' }}>→</span>
        <span style={{
          padding: '4px 10px', background: '#dcfce7', borderRadius: 4, fontWeight: 500,
        }}>业务系统</span>
        <span style={{ color: 'var(--text-muted)', margin: '0 4px' }}>│</span>
        <span style={{
          padding: '4px 10px', background: '#f5f3ff', borderRadius: 4, fontWeight: 500,
          color: '#6d28d9', fontSize: 10,
        }}>镜像 → L2+L3 深度审计</span>
      </div>
      <div style={{ display: 'flex', gap: 20, marginTop: 10, fontSize: 10, color: 'var(--text-muted)' }}>
        <span><i className="fa fa-shield" style={{ marginRight: 3, color: '#2563eb' }} />告警保底线</span>
        <span><i className="fa fa-search" style={{ marginRight: 3, color: '#7c3aed' }} />拦截挖深度</span>
        <span><i className="fa fa-check-circle" style={{ marginRight: 3, color: 'var(--green)' }} />互补运行，不互斥</span>
      </div>
    </div>
  </div>
);

const PipeStat: React.FC<{ label: string; value: string; color?: string }> = ({ label, value, color }) => (
  <div style={{ padding: '8px 10px', background: '#f9fafb', borderRadius: 6 }}>
    <div style={{ fontSize: 10, color: 'var(--text-secondary)' }}>{label}</div>
    <div style={{ fontSize: 18, fontWeight: 700, color: color || '#111827' }}>{value}</div>
  </div>
);

// ==================== Rules Tab ====================
const RulesTab: React.FC<{ rules: typeof interceptionRules }> = ({ rules }) => (
  <table className="data-table">
    <thead>
      <tr>
        <th>规则名称</th><th>检测类别</th><th>触发阈值</th><th>处置动作</th><th>今日命中</th><th>状态</th>
      </tr>
    </thead>
    <tbody>
      {rules.map(r => (
        <tr key={r.id}>
          <td style={{ fontWeight: 500 }}>{r.name}</td>
          <td><span className="tag" style={{ fontSize: 11 }}>{r.category}</span></td>
          <td>
            <span style={{
              fontSize: 11, padding: '2px 8px', borderRadius: 10,
              background: r.threshold.includes('Critical') ? '#fef2f2' : '#fffbeb',
              color: r.threshold.includes('Critical') ? 'var(--red)' : 'var(--orange)',
            }}>
              {r.threshold}
            </span>
          </td>
          <td>
            <span style={{
              fontSize: 11, fontWeight: 600,
              color: r.action.includes('阻断') ? 'var(--red)' : 'var(--orange)',
            }}>
              {r.action}
            </span>
          </td>
          <td style={{ fontWeight: 600 }}>{r.hitCount.toLocaleString()}</td>
          <td>
            <span style={{ color: 'var(--green)', fontSize: 12 }}><i className="fa fa-check-circle" /> 启用</span>
          </td>
        </tr>
      ))}
    </tbody>
  </table>
);

// ==================== Blacklist Tab ====================
const BlacklistTab: React.FC<{ blacklist: typeof blacklist }> = ({ blacklist }) => (
  <div>
    <div style={{ marginBottom: 12 }}>
      <button className="btn btn--outline" style={{ fontSize: 12 }}>
        <i className="fa fa-plus" style={{ marginRight: 4 }} />添加黑名单
      </button>
    </div>
    <table className="data-table">
      <thead>
        <tr>
          <th>智能体/端点</th><th>拉黑原因</th><th>操作人</th><th>添加时间</th><th>过期时间</th><th>操作</th>
        </tr>
      </thead>
      <tbody>
        {blacklist.map(b => (
          <tr key={b.id}>
            <td style={{ fontWeight: 500 }}>{b.agent}</td>
            <td style={{ fontSize: 12, color: 'var(--red)' }}>{b.reason}</td>
            <td style={{ fontSize: 12 }}>{b.addedBy}</td>
            <td style={{ fontSize: 12 }}>{b.addedAt}</td>
            <td style={{ fontSize: 12 }}>{b.expireAt}</td>
            <td>
              <button className="btn btn--outline" style={{ fontSize: 11, padding: '3px 10px', color: 'var(--green)' }}>
                <i className="fa fa-unlock" /> 解除
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

const TabBtn: React.FC<{ active: boolean; onClick: () => void; icon: string; label: string }> = ({ active, onClick, icon, label }) => (
  <button
    onClick={onClick}
    className="role-switcher__btn"
    style={{
      fontSize: 13, padding: '10px 20px', border: 'none',
      borderBottom: active ? '2px solid var(--primary)' : '2px solid transparent',
      borderRadius: 0, background: 'none',
      color: active ? 'var(--primary)' : 'var(--text-secondary)',
    }}
  >
    <i className={`fa ${icon}`} style={{ marginRight: 6 }} />{label}
  </button>
);
