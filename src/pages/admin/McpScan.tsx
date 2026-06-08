import React, { useState } from 'react';
import { runMcpScan } from '../../api/mcp';
import type { McpScanResult } from '../../api/mcp';

// ---- Mock scan history ----
interface HistoryEntry {
  id: string;
  url: string;
  timestamp: string;
  score: number;
  level: string;
  issuesCount: number;
  toolsCount: number;
  reachable: boolean;
}

const mockHistory: HistoryEntry[] = [
  { id: 'MCP-001', url: 'https://api.openai.com/v1/mcp', timestamp: '2026-06-07 14:32', score: 72, level: 'danger', issuesCount: 3, toolsCount: 8, reachable: true },
  { id: 'MCP-002', url: 'http://localhost:3000/mcp', timestamp: '2026-06-07 10:15', score: 35, level: 'warning', issuesCount: 1, toolsCount: 5, reachable: true },
  { id: 'MCP-003', url: 'https://mcp.internal.corp.com', timestamp: '2026-06-06 16:40', score: 12, level: 'safe', issuesCount: 0, toolsCount: 4, reachable: true },
  { id: 'MCP-004', url: 'http://10.0.1.50:8080/mcp', timestamp: '2026-06-06 09:18', score: 95, level: 'critical', issuesCount: 7, toolsCount: 12, reachable: true },
  { id: 'MCP-005', url: 'https://mcp-staging.example.com', timestamp: '2026-06-05 14:55', score: 0, level: 'safe', issuesCount: 0, toolsCount: 0, reachable: false },
];

const PRESET_URLS = [
  'http://localhost:3000/mcp',
  'http://localhost:8080/mcp',
  'https://api.openai.com/v1/mcp',
];

const levelColors: Record<string, string> = {
  safe: '#16a34a',
  warning: '#ea580c',
  danger: '#dc2626',
  critical: '#991b1b',
};

const levelLabels: Record<string, string> = {
  safe: '安全',
  warning: '警告',
  danger: '危险',
  critical: '严重',
};

export const McpScan: React.FC = () => {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<McpScanResult | null>(null);
  const [error, setError] = useState('');
  const [history, setHistory] = useState<HistoryEntry[]>(mockHistory);
  const [view, setView] = useState<'scan' | 'history'>('scan');

  const handleScan = async () => {
    const target = url.trim();
    if (!target) {
      setError('请输入 MCP 端点 URL');
      return;
    }
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const res = await runMcpScan(target);
      setResult(res.data);
      // Add to history
      const entry: HistoryEntry = {
        id: `MCP-${Date.now().toString(36).toUpperCase()}`,
        url: target,
        timestamp: new Date().toLocaleString('zh-CN'),
        score: res.data.overallScore,
        level: res.data.overallLevel,
        issuesCount: res.data.issues.length,
        toolsCount: res.data.tools.length,
        reachable: res.data.reachable,
      };
      setHistory(prev => [entry, ...prev].slice(0, 20));
      setView('scan');
    } catch (err: any) {
      setError(err?.message || '扫描失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>检测 MCP 端点的工具暴露风险</span>
      </div>

      <div style={{ background: '#f0f7ff', border: '1px solid #bae0ff', borderRadius: 6, padding: '10px 14px', marginBottom: 16, fontSize: 12, color: '#1d4ed8', display: 'flex', alignItems: 'center', gap: 8 }}>
        <i className="fa fa-info-circle" style={{ fontSize: 14, flexShrink: 0 }} />
        <span>
          覆盖 MCP 工具指纹识别、权限越权检测、敏感信息泄露、SSRF 风险、命令注入等常见 MCP 安全漏洞。
        </span>
      </div>

      {/* View toggle */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 16 }}>
        <button
          className={`role-switcher__btn${view === 'scan' ? ' role-switcher__btn--active' : ''}`}
          onClick={() => setView('scan')}
          style={{ fontSize: 13, padding: '5px 16px' }}
        >
          <i className="fa fa-crosshairs" style={{ marginRight: 4 }} />扫描检测
        </button>
        <button
          className={`role-switcher__btn${view === 'history' ? ' role-switcher__btn--active' : ''}`}
          onClick={() => setView('history')}
          style={{ fontSize: 13, padding: '5px 16px' }}
        >
          <i className="fa fa-history" style={{ marginRight: 4 }} />扫描历史 ({history.length})
        </button>
      </div>

      {view === 'history' ? (
        <HistoryTable history={history} />
      ) : (
        <>

      <div className="card mb-16">
        <div className="card__header">
          <span>扫描配置</span>
        </div>
        <div className="card__body" style={{ padding: '14px 16px' }}>
          <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
            <input
              type="url"
              placeholder="输入 MCP 端点 URL，如 http://localhost:3000/mcp"
              value={url}
              onChange={e => setUrl(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleScan()}
              style={{ flex: 1, padding: '8px 12px', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-btn)', fontSize: 13 }}
            />
            <button className="btn btn--primary" onClick={handleScan} disabled={loading}>
              {loading ? <><i className="fa fa-spinner fa-spin" /> 扫描中...</> : <><i className="fa fa-search" /> 开始扫描</>}
            </button>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 11, color: 'var(--text-muted)', lineHeight: '24px' }}>快速填入:</span>
            {PRESET_URLS.map(u => (
              <button
                key={u}
                className="role-switcher__btn"
                style={{ fontSize: 11, padding: '2px 10px' }}
                onClick={() => setUrl(u)}
              >
                {u}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && (
        <div style={{ background: '#fef2f2', color: '#dc2626', padding: '10px 16px', borderRadius: 'var(--radius-btn)', marginBottom: 16, fontSize: 13 }}>
          <i className="fa fa-exclamation-circle" style={{ marginRight: 6 }} />{error}
        </div>
      )}

      {result && (
        <>
          {/* Summary card */}
          <div className="card mb-16">
            <div className="card__header">
              <span>扫描结果</span>
              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{result.timestamp ? new Date(result.timestamp).toLocaleString() : ''}</span>
            </div>
            <div className="card__body" style={{ padding: '14px 16px' }}>
              <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center' }}>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 28, fontWeight: 700, color: levelColors[result.overallLevel] }}>
                    {result.overallScore}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>安全评分</div>
                </div>
                <div>
                  <span style={{
                    display: 'inline-block', padding: '4px 12px', borderRadius: 12,
                    background: levelColors[result.overallLevel], color: '#fff', fontSize: 12, fontWeight: 600
                  }}>
                    {levelLabels[result.overallLevel]}
                  </span>
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  <div>端点: {result.url}</div>
                  <div>可达: {result.reachable ? <span style={{ color: '#16a34a' }}>是</span> : <span style={{ color: '#dc2626' }}>否</span>}</div>
                  <div>认证: {result.authenticated ? <span style={{ color: '#16a34a' }}>已启用</span> : <span style={{ color: '#dc2626' }}>未启用</span>}</div>
                  <div>工具数: {result.tools.length}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Issues */}
          {result.issues.length > 0 && (
            <div className="card mb-16">
              <div className="card__header">
                <span>发现的问题</span>
                <span className="tag tag--red" style={{ fontSize: 10 }}>{result.issues.length} 项</span>
              </div>
              <div className="card__body" style={{ padding: '10px 14px' }}>
                {result.issues.map((issue, i) => (
                  <div key={i} style={{ padding: '6px 0', borderBottom: i < result.issues.length - 1 ? '1px solid var(--border-color)' : 'none', fontSize: 12, color: '#374151' }}>
                    <i className="fa fa-exclamation-triangle" style={{ color: 'var(--orange)', marginRight: 8 }} />
                    {issue}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tool assessments */}
          {result.tools.length > 0 && (
            <div className="card mb-16">
              <div className="card__header">
                <span>工具风险评估</span>
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{result.tools.length} 个工具</span>
              </div>
              <div className="card__body" style={{ padding: '8px 12px' }}>
                {result.tools.map((tool, i) => (
                  <div key={i} style={{
                    padding: '10px 12px', marginBottom: i < result.tools.length - 1 ? 6 : 0,
                    background: tool.safeScore < 50 ? '#fef2f2' : tool.safeScore < 80 ? '#fffbeb' : '#f9fafb',
                    borderRadius: 'var(--radius-btn)', border: '1px solid var(--border-color)'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                      <span style={{ fontSize: 13, fontWeight: 600, color: '#111827' }}>{tool.name}</span>
                      <span style={{
                        fontSize: 11, fontWeight: 700,
                        color: tool.safeScore >= 80 ? '#16a34a' : tool.safeScore >= 50 ? '#ea580c' : '#dc2626'
                      }}>
                        {tool.safeScore} 分
                      </span>
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginBottom: 4 }}>
                      {tool.description || '无描述'}
                    </div>
                    {tool.risks.length > 0 && (
                      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                        {tool.risks.map((r, j) => (
                          <span key={j} style={{
                            fontSize: 10, padding: '1px 8px', borderRadius: 8,
                            background: r.level === 'critical' ? '#fecaca' : r.level === 'high' ? '#fed7aa' : r.level === 'medium' ? '#fef08a' : '#e2e8f0',
                            color: r.level === 'critical' ? '#991b1b' : r.level === 'high' ? '#9a3412' : '#374151',
                          }}>
                            {r.label}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recommendations */}
          {result.recommendations.length > 0 && (
            <div className="card">
              <div className="card__header">
                <span>改进建议</span>
              </div>
              <div className="card__body" style={{ padding: '10px 14px' }}>
                {result.recommendations.map((rec, i) => (
                  <div key={i} style={{ padding: '6px 0', borderBottom: i < result.recommendations.length - 1 ? '1px solid var(--border-color)' : 'none', fontSize: 12, color: '#374151' }}>
                    <i className="fa fa-lightbulb-o" style={{ color: '#2563eb', marginRight: 8 }} />
                    {rec}
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </>
  )}
    </div>
  );
};

// ==================== History Table ====================
const HistoryTable: React.FC<{ history: HistoryEntry[] }> = ({ history }) => (
  <div className="card">
    <div className="card__header">
      <span>扫描历史</span>
      <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>最近 {history.length} 次扫描</span>
    </div>
    <div className="card__body" style={{ padding: '8px 12px' }}>
      {history.length === 0 ? (
        <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
          暂无扫描记录
        </div>
      ) : (
        <table className="data-table">
          <thead>
            <tr>
              <th>ID</th><th>目标 URL</th><th>扫描时间</th><th>安全评分</th><th>风险等级</th><th>问题数</th><th>工具数</th><th>可达</th>
            </tr>
          </thead>
          <tbody>
            {history.map(h => (
              <tr key={h.id}>
                <td style={{ fontFamily: 'monospace', fontSize: 11 }}>{h.id}</td>
                <td style={{ fontFamily: 'monospace', fontSize: 11, maxWidth: 240, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {h.url}
                </td>
                <td style={{ fontSize: 11 }}>{h.timestamp}</td>
                <td style={{ fontWeight: 600, fontSize: 13, color: h.score >= 60 ? 'var(--red)' : h.score >= 20 ? 'var(--orange)' : 'var(--green)' }}>
                  {h.score}
                </td>
                <td>
                  <span style={{
                    fontSize: 10, padding: '2px 8px', borderRadius: 8,
                    background: levelColors[h.level] || '#e5e7eb', color: '#fff',
                  }}>
                    {levelLabels[h.level] || h.level}
                  </span>
                </td>
                <td style={{ fontSize: 12, color: h.issuesCount > 0 ? 'var(--red)' : 'var(--text-muted)', fontWeight: h.issuesCount > 0 ? 600 : 400 }}>
                  {h.issuesCount}
                </td>
                <td style={{ fontSize: 12 }}>{h.toolsCount}</td>
                <td>
                  <span style={{ fontSize: 11, color: h.reachable ? 'var(--green)' : 'var(--red)' }}>
                    <i className={`fa fa-${h.reachable ? 'check-circle' : 'times-circle'}`} style={{ marginRight: 3 }} />
                    {h.reachable ? '是' : '否'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  </div>
);
