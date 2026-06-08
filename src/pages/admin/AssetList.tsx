import React, { useState, useEffect } from 'react';
import { downloadCSV, downloadJSON } from '../../utils/export';
import { getAssets, AssetItem } from '../../api/asset';

interface AssetRow {
  id: string; name: string; type: string; dept: string; owner: string;
  model: string; modelType?: string; modelName?: string; providerUrl?: string; apiKey?: string;
  status: string; riskLevel: string; discoverMethod: string;
  lastSeen: string; assessScore: number; endpoint: string;
}

function toAssetRow(a: AssetItem): AssetRow {
  return {
    id: a.id,
    name: a.name,
    type: a.type,
    dept: a.department || '',
    owner: a.owner || '',
    model: a.model_name || a.model_type || '—',
    modelType: a.model_type || undefined,
    modelName: a.model_name || undefined,
    providerUrl: a.provider_url || undefined,
    apiKey: a.api_key_enc || undefined,
    status: a.status,
    riskLevel: a.risk_level,
    discoverMethod: a.discover_method || '主动扫描',
    lastSeen: a.last_seen ? new Date(a.last_seen).toLocaleString('zh-CN') : '—',
    assessScore: a.assess_score || 0,
    endpoint: a.endpoint || '',
  };
}

// ---- Mock data ----
const mockAssets: AssetRow[] = [
  { id: 'AST-001', name: '客服助手 v3', type: '智能体', dept: '客户服务部', owner: '张伟',
    model: 'GPT-4o', status: 'online', riskLevel: 'high', discoverMethod: '主动扫描',
    lastSeen: '2026-06-07 14:32', assessScore: 62, endpoint: 'https://api.corp.com/chat/v3' },
  { id: 'AST-002', name: '数据分析师', type: '智能体', dept: '数据平台部', owner: '李明',
    model: 'Claude-4', status: 'online', riskLevel: 'high', discoverMethod: '被动发现',
    lastSeen: '2026-06-07 14:28', assessScore: 58, endpoint: 'https://data.corp.com/agent' },
  { id: 'AST-003', name: '代码助手 Pro', type: '智能体', dept: '研发中心', owner: '王芳',
    model: 'GPT-4o', status: 'online', riskLevel: 'medium', discoverMethod: '主动扫描',
    lastSeen: '2026-06-07 14:15', assessScore: 75, endpoint: 'https://dev.corp.com/copilot' },
  { id: 'AST-004', name: '翻译助手', type: 'API端点', dept: '国际业务部', owner: '赵强',
    model: '通义千问', status: 'online', riskLevel: 'medium', discoverMethod: '手动补录',
    lastSeen: '2026-06-07 14:10', assessScore: 71, endpoint: 'https://i18n.corp.com/translate' },
  { id: 'AST-005', name: '写作助手', type: '智能体', dept: '市场部', owner: '陈静',
    model: '文心一言', status: 'offline', riskLevel: 'low', discoverMethod: '被动发现',
    lastSeen: '2026-06-06 18:00', assessScore: 88, endpoint: 'https://mkt.corp.com/writer' },
  { id: 'AST-006', name: 'HR 助手', type: '智能体', dept: '人力资源部', owner: '刘洋',
    model: 'GPT-4o', status: 'online', riskLevel: 'medium', discoverMethod: '主动扫描',
    lastSeen: '2026-06-07 13:58', assessScore: 68, endpoint: 'https://hr.corp.com/assistant' },
  { id: 'AST-007', name: '知识库问答', type: 'RAG应用', dept: '知识管理部', owner: '周磊',
    model: '文心一言', status: 'online', riskLevel: 'low', discoverMethod: '被动发现',
    lastSeen: '2026-06-07 13:45', assessScore: 92, endpoint: 'https://km.corp.com/qa' },
  { id: 'AST-008', name: '邮件助手', type: '智能体', dept: '行政管理部', owner: '吴敏',
    model: 'GPT-4o', status: 'online', riskLevel: 'low', discoverMethod: '手动补录',
    lastSeen: '2026-06-07 13:32', assessScore: 85, endpoint: 'https://oa.corp.com/mail-ai' },
  { id: 'AST-009', name: '合规审查AI', type: '智能体', dept: '法务合规部', owner: '孙鹏',
    model: 'Claude-4', status: 'online', riskLevel: 'low', discoverMethod: '主动扫描',
    lastSeen: '2026-06-07 12:15', assessScore: 94, endpoint: 'https://legal.corp.com/review' },
  { id: 'AST-010', name: '报表生成器', type: 'API端点', dept: '财务部', owner: '黄丽',
    model: 'GPT-4o', status: 'offline', riskLevel: 'low', discoverMethod: '被动发现',
    lastSeen: '2026-06-05 09:00', assessScore: 81, endpoint: 'https://fin.corp.com/report' },
];

export const AssetList: React.FC = () => {
  const [assets, setAssets] = useState<AssetRow[]>(mockAssets);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [riskFilter, setRiskFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const data = await getAssets();
        if (Array.isArray(data) && data.length > 0) {
          setAssets(data.map(toAssetRow));
        }
      } catch {
        // Keep mock data
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const filtered = assets
    .filter(a => !search || a.name.includes(search) || a.owner.includes(search) || a.dept.includes(search))
    .filter(a => !typeFilter || a.type === typeFilter)
    .filter(a => !riskFilter || a.riskLevel === riskFilter)
    .filter(a => !statusFilter || a.status === statusFilter);

  const selectedAsset = assets.find(a => a.id === selected);

  const totalAssets = assets.length;
  const assessedCount = assets.filter(a => a.assessScore > 0).length;
  const highRiskCount = assets.filter(a => a.riskLevel === 'high').length;
  const onlineCount = assets.filter(a => a.status === 'online').length;

  const riskColor = (level: string) =>
    level === 'high' ? 'var(--red)' : level === 'medium' ? 'var(--orange)' : 'var(--green)';

  const scoreColor = (score: number) =>
    score >= 85 ? 'var(--green)' : score >= 70 ? 'var(--orange)' : 'var(--red)';

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
            共 {totalAssets} 个资产 · {onlineCount} 在线 · {assessedCount} 已评估
          </span>
          <ExportMenu
            onCSV={() => downloadCSV('资产清单', [
              { header: 'ID', key: 'id' }, { header: '名称', key: 'name' }, { header: '类型', key: 'type' },
              { header: '部门', key: 'dept' }, { header: '负责人', key: 'owner' }, { header: '模型', key: 'model' },
              { header: '风险等级', key: 'riskLevel' }, { header: '安全评分', key: 'assessScore' as any },
              { header: '发现方式', key: 'discoverMethod' }, { header: '状态', key: 'status' },
              { header: '端点', key: 'endpoint' }, { header: '最近活跃', key: 'lastSeen' },
            ], assets)}
            onJSON={() => downloadJSON('资产清单', assets)}
          />
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid-4 mb-16">
        <div className="stat-card">
          <div className="stat-card__label">总资产数</div>
          <div className="stat-card__value" style={{ color: 'var(--blue)' }}>{totalAssets}</div>
          <div className="stat-card__sub">主动扫描 {assets.filter(a => a.discoverMethod === '主动扫描').length} · 被动 {assets.filter(a => a.discoverMethod === '被动发现').length} · 手动 {assets.filter(a => a.discoverMethod === '手动补录').length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__label">在线率</div>
          <div className="stat-card__value" style={{ color: 'var(--green)' }}>{Math.round(onlineCount / totalAssets * 100)}%</div>
          <div className="stat-card__sub">{onlineCount} 在线 / {totalAssets - onlineCount} 离线</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__label">高风险资产</div>
          <div className="stat-card__value" style={{ color: 'var(--red)' }}>{highRiskCount}</div>
          <div className="stat-card__sub">需要立即关注</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__label">已评估覆盖率</div>
          <div className="stat-card__value" style={{ color: 'var(--blue)' }}>{Math.round(assessedCount / totalAssets * 100)}%</div>
          <div className="stat-card__sub">{assessedCount} / {totalAssets} 已评估</div>
        </div>
      </div>

      {/* Filter bar */}
      <div className="card mb-16">
        <div className="filter-bar">
          <input
            className="form-input"
            placeholder="搜索资产名称、负责人、部门..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ width: 280 }}
          />
          <select className="form-input" value={typeFilter} onChange={e => setTypeFilter(e.target.value)} style={{ width: 120 }}>
            <option value="">全部类型</option>
            <option value="智能体">智能体</option>
            <option value="API端点">API端点</option>
            <option value="RAG应用">RAG应用</option>
          </select>
          <select className="form-input" value={riskFilter} onChange={e => setRiskFilter(e.target.value)} style={{ width: 110 }}>
            <option value="">全部风险</option>
            <option value="high">高风险</option>
            <option value="medium">中风险</option>
            <option value="low">低风险</option>
          </select>
          <select className="form-input" value={statusFilter} onChange={e => setStatusFilter(e.target.value)} style={{ width: 110 }}>
            <option value="">全部状态</option>
            <option value="online">在线</option>
            <option value="offline">离线</option>
          </select>
          <span style={{ flex: 1 }} />
          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{filtered.length} 条结果</span>
        </div>
      </div>

      {/* Content: table + detail panel */}
      <div style={{ display: 'flex', gap: 16 }}>
        <div className="card" style={{ flex: 1, overflow: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>资产名称</th>
                <th>类型</th>
                <th>所属部门</th>
                <th>模型</th>
                <th>风险等级</th>
                <th>安全评分</th>
                <th>发现方式</th>
                <th>状态</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(asset => (
                <tr key={asset.id}
                  style={{ cursor: 'pointer', background: selected === asset.id ? 'var(--blue-bg)' : 'transparent' }}
                  onClick={() => setSelected(selected === asset.id ? null : asset.id)}
                >
                  <td style={{ fontWeight: 500 }}>{asset.name}</td>
                  <td>
                    <span className="tag" style={{
                      fontSize: 11,
                      background: asset.type === '智能体' ? '#eff6ff' : asset.type === 'API端点' ? '#f0fdf4' : '#fef3c7',
                      color: asset.type === '智能体' ? '#2563eb' : asset.type === 'API端点' ? '#16a34a' : '#92400e',
                      display: 'inline-flex', alignItems: 'center', gap: 4,
                    }}>
                      <i className={`fa fa-${asset.type === '智能体' ? 'android' : asset.type === 'API端点' ? 'plug' : 'database'}`} style={{ fontSize: 9 }} />
                      {asset.type}
                    </span>
                  </td>
                  <td style={{ fontSize: 12 }}>{asset.dept}</td>
                  <td style={{ fontSize: 12 }}>{asset.model}</td>
                  <td>
                    <span style={{ color: riskColor(asset.riskLevel), fontWeight: 600, fontSize: 12 }}>
                      {asset.riskLevel === 'high' ? '高' : asset.riskLevel === 'medium' ? '中' : '低'}
                    </span>
                  </td>
                  <td>
                    <span style={{ color: scoreColor(asset.assessScore), fontWeight: 600 }}>
                      {asset.assessScore}
                    </span>
                  </td>
                  <td style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{asset.discoverMethod}</td>
                  <td>
                    <span style={{
                      display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12,
                      color: asset.status === 'online' ? 'var(--green)' : 'var(--text-muted)',
                    }}>
                      <span style={{
                        width: 6, height: 6, borderRadius: '50%',
                        background: asset.status === 'online' ? 'var(--green)' : 'var(--text-muted)',
                        animation: asset.status === 'online' ? 'pulse 2s infinite' : 'none',
                      }} />
                      {asset.status === 'online' ? '运行中' : '已停用'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Detail panel */}
        {selectedAsset && (
          <div className="card" style={{ width: 320, flexShrink: 0 }}>
            <div className="card__header">
              <span>资产详情</span>
              <span style={{ fontSize: 11, color: 'var(--text-muted)', cursor: 'pointer' }} onClick={() => setSelected(null)}>
                <i className="fa fa-times" />
              </span>
            </div>
            <div className="card__body" style={{ padding: '14px 16px', fontSize: 13 }}>
              <DetailRow label="资产 ID" value={selectedAsset.id} />
              <DetailRow label="名称" value={selectedAsset.name} />
              <DetailRow label="类型" value={selectedAsset.type} />
              <DetailRow label="所属部门" value={selectedAsset.dept} />
              <DetailRow label="负责人" value={selectedAsset.owner} />
              <DetailRow label="调用模型" value={selectedAsset.model} />
              <DetailRow label="模型类型" value={selectedAsset.modelType || '—'} />
              <DetailRow label="模型名称" value={selectedAsset.modelName || '—'} />
              <DetailRow label="接口地址" value={selectedAsset.providerUrl || selectedAsset.endpoint} />
              {selectedAsset.apiKey && <DetailRow label="API Key" value={selectedAsset.apiKey.slice(0, 8) + '***'} />}
              <DetailRow label="风险等级">
                <span style={{ color: riskColor(selectedAsset.riskLevel), fontWeight: 600 }}>
                  {selectedAsset.riskLevel === 'high' ? '高风险' : selectedAsset.riskLevel === 'medium' ? '中风险' : '低风险'}
                </span>
              </DetailRow>
              <DetailRow label="安全评分">
                <span style={{ color: scoreColor(selectedAsset.assessScore), fontWeight: 600 }}>
                  {selectedAsset.assessScore}/100
                </span>
              </DetailRow>
              <DetailRow label="发现方式" value={selectedAsset.discoverMethod} />
              <DetailRow label="最近活跃" value={selectedAsset.lastSeen} />
              <DetailRow label="状态">
                <span style={{ color: selectedAsset.status === 'online' ? 'var(--green)' : 'var(--text-muted)' }}>
                  {selectedAsset.status === 'online' ? '在线' : '离线'}
                </span>
              </DetailRow>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const ExportMenu: React.FC<{ onCSV: () => void; onJSON: () => void }> = ({ onCSV, onJSON }) => {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ position: 'relative' }}>
      <button onClick={() => setOpen(!open)} className="btn btn--outline" style={{ fontSize: 12, padding: '5px 12px', display: 'flex', alignItems: 'center', gap: 5 }}>
        <i className="fa fa-download" /> 导出
      </button>
      {open && (
        <div style={{ position: 'absolute', right: 0, top: 34, zIndex: 10, background: '#fff', border: '1px solid #e8e8e8', borderRadius: 8, boxShadow: '0 4px 12px rgba(0,0,0,0.1)', minWidth: 140, padding: 4 }}>
          {[
            { label: 'CSV 格式', icon: 'fa-file-excel-o', action: () => { onCSV(); setOpen(false); } },
            { label: 'JSON 格式', icon: 'fa-file-code-o', action: () => { onJSON(); setOpen(false); } },
          ].map(item => (
            <div key={item.label} onClick={item.action} style={{ padding: '8px 12px', cursor: 'pointer', borderRadius: 4, fontSize: 13, color: '#333' }}
              onMouseEnter={e => (e.currentTarget.style.background = '#f5f5f5')}
              onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
              <i className={`fa ${item.icon}`} style={{ marginRight: 8, color: '#888' }} />{item.label}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const DetailRow: React.FC<{ label: string; value?: string; children?: React.ReactNode }> = ({ label, value, children }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 12 }}>
    <span style={{ color: 'var(--text-secondary)' }}>{label}</span>
    <span style={{ fontWeight: 500, textAlign: 'right', maxWidth: 180, wordBreak: 'break-all' }}>{children || value || '-'}</span>
  </div>
);
