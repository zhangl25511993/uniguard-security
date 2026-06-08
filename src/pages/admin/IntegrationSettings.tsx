import React, { useState } from 'react';

// ---- Mock data ----
const webhookConfigs = [
  { id: 'WH-001', name: '钉钉告警通知', type: 'dingtalk', url: 'https://oapi.dingtalk.com/robot/send?access_token=***', status: 'enabled', events: ['告警', '拦截'], lastSent: '2026-06-07 14:32' },
  { id: 'WH-002', name: '飞书安全群', type: 'feishu', url: 'https://open.feishu.cn/open-apis/bot/v2/hook/***', status: 'enabled', events: ['告警'], lastSent: '2026-06-07 14:28' },
  { id: 'WH-003', name: '企业微信通知', type: 'wecom', url: 'https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=***', status: 'disabled', events: ['告警', '拦截', '工单'], lastSent: '--' },
  { id: 'WH-004', name: 'SIEM Syslog 转发', type: 'syslog', url: 'syslog://siem.corp.com:514', status: 'enabled', events: ['全部事件'], lastSent: '2026-06-07 14:30' },
];

const apiKeys = [
  { id: 'API-001', name: '生产环境集成', key: 'ug_pk_****a1b2', created: '2026-05-15', lastUsed: '2026-06-07 14:30', permissions: ['读取资产', '触发扫描', '查询告警'] },
  { id: 'API-002', name: 'CI/CD 自动注册', key: 'ug_pk_****c3d4', created: '2026-06-01', lastUsed: '2026-06-07 12:00', permissions: ['资产注册', '触发扫描'] },
];

const integrationLogs = [
  { id: 'LOG-001', time: '2026-06-07 14:32:15', type: 'webhook', target: '钉钉告警通知', event: '风险告警', status: 'success' },
  { id: 'LOG-002', time: '2026-06-07 14:30:08', type: 'syslog', target: 'SIEM Syslog 转发', event: '拦截事件', status: 'success' },
  { id: 'LOG-003', time: '2026-06-07 14:28:45', type: 'webhook', target: '飞书安全群', event: '风险告警', status: 'success' },
  { id: 'LOG-004', time: '2026-06-07 14:15:22', type: 'api', target: 'CI/CD 自动注册', event: '资产注册', status: 'success' },
  { id: 'LOG-005', time: '2026-06-07 13:50:00', type: 'webhook', target: '企业微信通知', event: '工单创建', status: 'failed' },
];

export const IntegrationSettings: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'webhook' | 'apikey' | 'logs'>('webhook');

  return (
    <div>
      <div className="page-header">
        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Webhook、API Key、推送日志管理</span>
      </div>

      {/* Tabs */}
      <div className="card">
        <div className="card__header" style={{ padding: '0' }}>
          <div style={{ display: 'flex', borderBottom: '1px solid var(--border)' }}>
            <TabBtn active={activeTab === 'webhook'} onClick={() => setActiveTab('webhook')} label="Webhook / Syslog" />
            <TabBtn active={activeTab === 'apikey'} onClick={() => setActiveTab('apikey')} label="API Key 管理" />
            <TabBtn active={activeTab === 'logs'} onClick={() => setActiveTab('logs')} label="推送日志" />
          </div>
        </div>

        <div className="card__body" style={{ padding: '16px' }}>
          {activeTab === 'webhook' && <WebhookTab />}
          {activeTab === 'apikey' && <ApiKeyTab />}
          {activeTab === 'logs' && <LogsTab />}
        </div>
      </div>
    </div>
  );
};

// ==================== Webhook Tab ====================
const WebhookTab: React.FC = () => (
  <div>
    <div style={{ marginBottom: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
        配置告警通知的推送目标，支持钉钉、飞书、企业微信、Slack 及标准 Syslog
      </span>
      <button className="btn btn--primary" style={{ fontSize: 12 }}>
        <i className="fa fa-plus" style={{ marginRight: 4 }} />添加推送通道
      </button>
    </div>

    <table className="data-table">
      <thead>
        <tr>
          <th>通道名称</th><th>类型</th><th>推送地址</th><th>触发事件</th><th>最近推送</th><th>状态</th><th>操作</th>
        </tr>
      </thead>
      <tbody>
        {webhookConfigs.map(w => (
          <tr key={w.id}>
            <td style={{ fontWeight: 500 }}>{w.name}</td>
            <td>
              <span className="tag" style={{ fontSize: 11 }}>
                <i className={`fa fa-${w.type === 'dingtalk' ? 'wechat' : w.type === 'feishu' ? 'comments' : w.type === 'wecom' ? 'weixin' : 'server'}`} style={{ marginRight: 4 }} />
                {w.type === 'dingtalk' ? '钉钉' : w.type === 'feishu' ? '飞书' : w.type === 'wecom' ? '企业微信' : 'Syslog'}
              </span>
            </td>
            <td style={{ fontSize: 11, fontFamily: 'monospace', maxWidth: 250, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {w.url}
            </td>
            <td style={{ fontSize: 11 }}>
              {w.events.map(e => (
                <span key={e} className="tag" style={{ fontSize: 10, marginRight: 3 }}>
                  {e}
                </span>
              ))}
            </td>
            <td style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{w.lastSent}</td>
            <td>
              <span style={{
                fontSize: 11, color: w.status === 'enabled' ? 'var(--green)' : 'var(--text-muted)',
              }}>
                <i className={`fa fa-${w.status === 'enabled' ? 'check-circle' : 'pause-circle'}`} style={{ marginRight: 3 }} />
                {w.status === 'enabled' ? '已启用' : '已停用'}
              </span>
            </td>
            <td>
              <button className="btn btn--outline" style={{ fontSize: 11, padding: '3px 8px', marginRight: 4 }}>编辑</button>
              <button className="btn btn--outline" style={{ fontSize: 11, padding: '3px 8px', color: 'var(--red)' }}>删除</button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>

    <div style={{ marginTop: 16, padding: '12px 14px', background: '#f0fdf4', borderRadius: 6, border: '1px solid #bbf7d0' }}>
      <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 4, color: '#166534' }}>
        <i className="fa fa-lightbulb-o" style={{ marginRight: 4 }} />低改造成本说明
      </div>
      <div style={{ fontSize: 12, color: '#14532d', lineHeight: 1.6 }}>
        所有推送通道均为平台主动出站 HTTP/HTTPS 请求，无需客户开放防火墙入站端口。
        支持自定义 Header 和 Payload 模板，可适配各类告警平台格式。
        提供标准 Syslog RFC 5424 格式，可直接接入 Splunk、ELK 等 SIEM 系统。
      </div>
    </div>
  </div>
);

// ==================== API Key Tab ====================
const ApiKeyTab: React.FC = () => (
  <div>
    <div style={{ marginBottom: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
        管理外部系统调用 Uniguard API 的访问密钥
      </span>
      <button className="btn btn--primary" style={{ fontSize: 12 }}>
        <i className="fa fa-plus" style={{ marginRight: 4 }} />创建 API Key
      </button>
    </div>

    <table className="data-table">
      <thead>
        <tr>
          <th>名称</th><th>API Key</th><th>权限范围</th><th>创建时间</th><th>最近使用</th><th>操作</th>
        </tr>
      </thead>
      <tbody>
        {apiKeys.map(k => (
          <tr key={k.id}>
            <td style={{ fontWeight: 500 }}>{k.name}</td>
            <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{k.key}</td>
            <td>
              {k.permissions.map(p => (
                <span key={p} className="tag" style={{ fontSize: 10, marginRight: 3 }}>{p}</span>
              ))}
            </td>
            <td style={{ fontSize: 12 }}>{k.created}</td>
            <td style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{k.lastUsed}</td>
            <td>
              <button className="btn btn--outline" style={{ fontSize: 11, padding: '3px 8px', marginRight: 4 }}>重新生成</button>
              <button className="btn btn--outline" style={{ fontSize: 11, padding: '3px 8px', color: 'var(--red)' }}>吊销</button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>

    <div style={{ marginTop: 16, padding: '12px 14px', background: '#f9fafb', borderRadius: 6 }}>
      <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 6 }}>API 文档</div>
      <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.8 }}>
        <div><i className="fa fa-book" style={{ marginRight: 6, color: 'var(--primary)' }} />
          <span style={{ color: 'var(--primary)', cursor: 'pointer' }}>OpenAPI/Swagger 文档</span> — 在线交互式 API 文档
        </div>
        <div><i className="fa fa-code" style={{ marginRight: 6, color: 'var(--primary)' }} />
          <span style={{ color: 'var(--primary)', cursor: 'pointer' }}>Python SDK</span> · <span style={{ color: 'var(--primary)', cursor: 'pointer' }}>Shell SDK</span> — 快速集成示例
        </div>
        <div><i className="fa fa-key" style={{ marginRight: 6, color: 'var(--primary)' }} />
          认证方式: <code style={{ fontSize: 11, background: '#e5e7eb', padding: '1px 6px', borderRadius: 3 }}>Authorization: Bearer ug_pk_****</code>
        </div>
      </div>
    </div>
  </div>
);

// ==================== Logs Tab ====================
const LogsTab: React.FC = () => (
  <div>
    <div className="filter-bar" style={{ marginBottom: 12 }}>
      <select className="form-input" style={{ width: 120 }}>
        <option>全部类型</option>
        <option>webhook</option>
        <option>syslog</option>
        <option>api</option>
      </select>
      <select className="form-input" style={{ width: 110 }}>
        <option>全部状态</option>
        <option>success</option>
        <option>failed</option>
      </select>
      <span style={{ flex: 1 }} />
      <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>最近 50 条</span>
    </div>

    <table className="data-table">
      <thead>
        <tr>
          <th>时间</th><th>类型</th><th>目标</th><th>事件</th><th>状态</th>
        </tr>
      </thead>
      <tbody>
        {integrationLogs.map(l => (
          <tr key={l.id}>
            <td style={{ fontSize: 12, fontFamily: 'monospace' }}>{l.time}</td>
            <td><span className="tag" style={{ fontSize: 11 }}>{l.type}</span></td>
            <td style={{ fontSize: 12 }}>{l.target}</td>
            <td style={{ fontSize: 12 }}>{l.event}</td>
            <td>
              <span style={{
                fontSize: 11, fontWeight: 500,
                color: l.status === 'success' ? 'var(--green)' : 'var(--red)',
              }}>
                <i className={`fa fa-${l.status === 'success' ? 'check' : 'times'}-circle`} style={{ marginRight: 3 }} />
                {l.status === 'success' ? '成功' : '失败'}
              </span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

const TabBtn: React.FC<{ active: boolean; onClick: () => void; label: string }> = ({ active, onClick, label }) => (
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
    {label}
  </button>
);
