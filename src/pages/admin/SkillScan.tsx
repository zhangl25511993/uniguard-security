import React, { useState, useRef } from 'react';

// ---- Mock scan history ----
interface SkillHistoryEntry {
  id: string;
  filename: string;
  size: number;
  timestamp: string;
  score: number;
  safe: boolean;
  filesScanned: number;
  flaggedFiles: number;
}

const mockSkillHistory: SkillHistoryEntry[] = [
  { id: 'SK-001', filename: 'code-review-assistant.skill', size: 2457600, timestamp: '2026-06-07 14:32', score: 75, safe: false, filesScanned: 18, flaggedFiles: 3 },
  { id: 'SK-002', filename: 'data-analyzer-v2.zip', size: 5120000, timestamp: '2026-06-07 10:15', score: 42, safe: false, filesScanned: 25, flaggedFiles: 2 },
  { id: 'SK-003', filename: 'translator-plugin.skill', size: 1024000, timestamp: '2026-06-06 16:40', score: 8, safe: true, filesScanned: 12, flaggedFiles: 0 },
  { id: 'SK-004', filename: 'admin-toolkit.tar.gz', size: 8192000, timestamp: '2026-06-06 09:18', score: 92, safe: false, filesScanned: 32, flaggedFiles: 7 },
  { id: 'SK-005', filename: 'simple-echo.skill', size: 512000, timestamp: '2026-06-05 14:55', score: 0, safe: true, filesScanned: 5, flaggedFiles: 0 },
];

interface FileResult {
  filename: string;
  size: number;
  safe: boolean;
  score: number;
  triggers: string[];
  reason: string;
}

interface ScanData {
  filename: string;
  packageSize: number;
  filesScanned: number;
  results: FileResult[];
  summary: { safe: boolean; score: number; totalFiles: number; flaggedFiles: number };
}

export const SkillScan: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ScanData | null>(null);
  const [error, setError] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [history, setHistory] = useState<SkillHistoryEntry[]>(mockSkillHistory);
  const [view, setView] = useState<'scan' | 'history'>('scan');
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = (f: File | null) => {
    setError('');
    setResult(null);
    if (!f) return;
    const name = f.name.toLowerCase();
    if (!name.endsWith('.zip') && !name.endsWith('.tar') && !name.endsWith('.gz') && !name.endsWith('.tgz') && !name.endsWith('.skill')) {
      setError('不支持的文件格式，请上传 .zip / .tar / .gz / .skill 文件');
      return;
    }
    if (f.size > 50 * 1024 * 1024) {
      setError('文件大小不能超过 50MB');
      return;
    }
    setFile(f);
  };

  const handleScan = async () => {
    if (!file) { setError('请先选择 Skill 包文件'); return; }
    setLoading(true);
    setError('');
    setResult(null);

    try {
      const form = new FormData();
      form.append('file', file);

      const token = localStorage.getItem('token');
      const res = await fetch('http://localhost:3001/api/admin/skill-scan', {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: form,
        credentials: 'include',
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: '上传失败' }));
        throw new Error(err.error || `HTTP ${res.status}`);
      }

      const data = await res.json();
      if (!data.success) throw new Error(data.error || '扫描失败');
      setResult(data.data);
      // Add to history
      const entry: SkillHistoryEntry = {
        id: `SK-${Date.now().toString(36).toUpperCase()}`,
        filename: data.data.filename,
        size: data.data.packageSize,
        timestamp: new Date().toLocaleString('zh-CN'),
        score: data.data.summary.score,
        safe: data.data.summary.safe,
        filesScanned: data.data.filesScanned,
        flaggedFiles: data.data.summary.flaggedFiles,
      };
      setHistory(prev => [entry, ...prev].slice(0, 20));
      setView('scan');
    } catch (err: any) {
      setError(err?.message || '扫描失败');
    } finally {
      setLoading(false);
    }
  };

  const scoreColor = (s: number) => s >= 60 ? '#dc2626' : s >= 20 ? '#ea580c' : '#16a34a';
  const formatSize = (bytes: number) => bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)}MB` : bytes > 1024 ? `${(bytes / 1024).toFixed(1)}KB` : `${bytes}B`;

  return (
    <div>
      <div className="page-header">
        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>上传 Skill 包，自动解包并检测内容安全性</span>
      </div>

      {/* View toggle */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 16 }}>
        <button
          className={`role-switcher__btn${view === 'scan' ? ' role-switcher__btn--active' : ''}`}
          onClick={() => setView('scan')}
          style={{ fontSize: 13, padding: '5px 16px' }}
        >
          <i className="fa fa-shield" style={{ marginRight: 4 }} />安全扫描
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
        <SkillHistoryTable history={history} />
      ) : (
        <>

      {/* Upload area */}
      <div className="card mb-16">
        <div className="card__header"><span>上传 Skill 包</span></div>
        <div className="card__body" style={{ padding: '16px' }}>
          <div
            onDragOver={e => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={e => { e.preventDefault(); setDragOver(false); handleFile(e.dataTransfer.files[0]); }}
            onClick={() => fileRef.current?.click()}
            style={{
              border: `2px dashed ${dragOver ? '#1677ff' : '#d9d9d9'}`,
              borderRadius: 8, padding: '32px 20px', textAlign: 'center', cursor: 'pointer',
              background: dragOver ? '#f0f7ff' : '#fafafa', transition: 'all 0.2s',
              marginBottom: 12,
            }}
          >
            <i className="fa fa-cloud-upload" style={{ fontSize: 28, color: '#bbb', marginBottom: 8 }} />
            <div style={{ fontSize: 14, fontWeight: 500, color: '#333' }}>
              {file ? file.name : '点击或拖拽 Skill 包到此处'}
            </div>
            <div style={{ fontSize: 11, color: '#999', marginTop: 4 }}>
              支持 .zip / .tar / .gz / .skill · 最大 50MB
            </div>
            {file && (
              <div style={{ fontSize: 11, color: '#1677ff', marginTop: 4 }}>
                已选择: {file.name} ({formatSize(file.size)})
              </div>
            )}
          </div>
          <input ref={fileRef} type="file" accept=".zip,.tar,.gz,.tgz,.skill" style={{ display: 'none' }}
            onChange={e => handleFile(e.target.files?.[0] || null)} />

          <button className="btn btn--primary" onClick={handleScan} disabled={loading || !file}
            style={{ width: '100%', padding: '10px' }}>
            {loading ? <><i className="fa fa-spinner fa-spin" /> 扫描中，正在解包和分析...</>
              : <><i className="fa fa-shield" /> 开始安全扫描</>}
          </button>

          <div style={{ fontSize: 11, color: '#999', marginTop: 8, lineHeight: 1.6 }}>
            <i className="fa fa-info-circle" style={{ marginRight: 4 }} />
            扫描流程：解包 Skill 文件 → 提取文本内容 → L1 规则引擎检测 →
            识别敏感词、OWASP 载荷、数据泄露模式 → 输出逐文件安全报告
          </div>
        </div>
      </div>

      {error && (
        <div style={{ background: '#fef2f2', color: '#dc2626', padding: '10px 16px', borderRadius: 6, marginBottom: 16, fontSize: 13 }}>
          <i className="fa fa-exclamation-circle" style={{ marginRight: 6 }} />{error}
        </div>
      )}

      {/* Results */}
      {result && (
        <>
          {/* Summary */}
          <div className="card mb-16">
            <div className="card__header"><span>扫描摘要</span></div>
            <div className="card__body" style={{ padding: '14px 16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 32, fontWeight: 700, color: scoreColor(result.summary.score) }}>
                    {result.summary.score}
                  </div>
                  <div style={{ fontSize: 11, color: '#888' }}>风险评分</div>
                </div>
                <div>
                  <span style={{
                    display: 'inline-block', padding: '4px 14px', borderRadius: 12, fontSize: 12, fontWeight: 600,
                    background: result.summary.safe ? '#dcfce7' : '#fecaca',
                    color: result.summary.safe ? '#16a34a' : '#dc2626',
                  }}>
                    {result.summary.safe ? '通过' : '存在风险'}
                  </span>
                </div>
                <div style={{ fontSize: 12, color: '#666' }}>
                  <div>文件名: {result.filename}</div>
                  <div>包大小: {formatSize(result.packageSize)}</div>
                  <div>扫描文件: {result.filesScanned} 个</div>
                  <div>标记文件: <span style={{ color: result.summary.flaggedFiles > 0 ? '#dc2626' : '#16a34a', fontWeight: 600 }}>
                    {result.summary.flaggedFiles} 个</span></div>
                </div>
              </div>
            </div>
          </div>

          {/* Per-file results */}
          {result.results.length > 0 && (
            <div className="card">
              <div className="card__header">
                <span>逐文件检测结果</span>
                <span style={{ fontSize: 11, color: '#888' }}>{result.results.length} 个文件</span>
              </div>
              <div className="card__body" style={{ padding: '8px 12px' }}>
                {result.results.map((r, i) => (
                  <div key={i} style={{
                    padding: '10px 12px', marginBottom: i < result.results.length - 1 ? 6 : 0,
                    background: r.safe ? '#f9fafb' : r.score >= 80 ? '#fef2f2' : '#fffbeb',
                    borderRadius: 6, border: '1px solid #f0f0f0',
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                      <span style={{ fontSize: 12, fontWeight: 600, fontFamily: 'monospace', color: '#333' }}>
                        {r.filename}
                      </span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontSize: 10, color: '#999' }}>{formatSize(r.size)}</span>
                        <span style={{ fontSize: 11, fontWeight: 700, color: scoreColor(r.score) }}>{r.score} 分</span>
                        <span style={{ fontSize: 10, padding: '1px 8px', borderRadius: 8,
                          background: r.safe ? '#dcfce7' : '#fecaca', color: r.safe ? '#16a34a' : '#dc2626' }}>
                          {r.safe ? '安全' : '风险'}
                        </span>
                      </div>
                    </div>
                    <div style={{ fontSize: 11, color: '#888' }}>{r.reason}</div>
                    {r.triggers.length > 0 && (
                      <div style={{ marginTop: 6, display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                        {r.triggers.map((t, j) => (
                          <span key={j} style={{ fontSize: 10, padding: '2px 8px', borderRadius: 4,
                            background: '#fff1f0', color: '#cf1322', border: '1px solid #ffa39e' }}>
                            {t}
                          </span>
                        ))}
                      </div>
                    )}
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

// ==================== Skill History Table ====================
const SkillHistoryTable: React.FC<{ history: SkillHistoryEntry[] }> = ({ history }) => (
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
              <th>ID</th><th>文件名</th><th>大小</th><th>扫描时间</th><th>风险评分</th><th>结果</th><th>扫描文件</th><th>标记文件</th>
            </tr>
          </thead>
          <tbody>
            {history.map(h => (
              <tr key={h.id}>
                <td style={{ fontFamily: 'monospace', fontSize: 11 }}>{h.id}</td>
                <td style={{ fontFamily: 'monospace', fontSize: 11, maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {h.filename}
                </td>
                <td style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{formatSizeStatic(h.size)}</td>
                <td style={{ fontSize: 11 }}>{h.timestamp}</td>
                <td style={{ fontWeight: 600, fontSize: 13, color: h.score >= 60 ? 'var(--red)' : h.score >= 20 ? 'var(--orange)' : 'var(--green)' }}>
                  {h.score}
                </td>
                <td>
                  <span style={{
                    fontSize: 10, padding: '2px 8px', borderRadius: 8,
                    background: h.safe ? '#dcfce7' : '#fecaca',
                    color: h.safe ? '#16a34a' : '#dc2626',
                    fontWeight: 500,
                  }}>
                    {h.safe ? '通过' : '风险'}
                  </span>
                </td>
                <td style={{ fontSize: 12 }}>{h.filesScanned}</td>
                <td style={{ fontSize: 12, color: h.flaggedFiles > 0 ? 'var(--red)' : 'var(--text-muted)', fontWeight: h.flaggedFiles > 0 ? 600 : 400 }}>
                  {h.flaggedFiles}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  </div>
);

const formatSizeStatic = (bytes: number) => bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)}MB` : bytes > 1024 ? `${(bytes / 1024).toFixed(1)}KB` : `${bytes}B`;
