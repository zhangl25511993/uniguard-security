import React, { useState, useEffect } from 'react';
import { getEmployeeUsage } from '../../api/employee';

interface UsageRecord {
  id?: number;
  model: string;
  model_name?: string;
  task: string;
  time: string;
  tokens: number;
}

interface UsageData {
  records?: UsageRecord[];
  today_total?: number;
  today_tokens?: number;
}

type Period = 'today' | '7d' | '30d';

const periodLabels: Record<Period, string> = { today: '今天', '7d': '近7天', '30d': '近30天' };

const PAGE_SIZE = 6;

export const MyUsage: React.FC = () => {
  const [usageData, setUsageData] = useState<UsageData | null>(null);
  const [loadingUsage, setLoadingUsage] = useState(true);
  const [error, setError] = useState('');

  const [period, setPeriod] = useState<Period>('today');
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState('');

  const loadUsage = async () => {
    setLoadingUsage(true);
    setError('');
    try {
      const data = await getEmployeeUsage();
      if (Array.isArray(data)) {
        // If response is an array of records
        setUsageData({ records: data, today_total: data.reduce((s: number, r: any) => s + (r.tokens || 0), 0) });
      } else if (data && typeof data === 'object') {
        const mapped: UsageRecord[] = (data.records && Array.isArray(data.records) ? data.records : []).map((r: any) => ({
          model: r.model_name || r.model || '—',
          task: r.task || r.purpose || '—',
          time: r.time || r.created_at || '—',
          tokens: r.tokens || 0,
        }));
        setUsageData({ records: mapped, today_total: data.today_total || data.today_tokens || 0 });
      } else {
        setUsageData({ records: [], today_total: 0 });
      }
    } catch (err: any) {
      setError(err?.message || '加载使用记录失败');
      setUsageData({ records: [], today_total: 0 });
    } finally {
      setLoadingUsage(false);
    }
  };

  useEffect(() => {
    loadUsage();
  }, []);

  if (loadingUsage) {
    return <div className="page-loading">加载中...</div>;
  }

  const records: UsageRecord[] = usageData?.records || [];
  const todayTotal = usageData?.today_total || records.reduce((s, r) => s + r.tokens, 0);

  const filtered = records.filter(r => {
    if (search.trim() && !r.model.includes(search.trim()) && !r.task.includes(search.trim())) return false;
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const start = page * PAGE_SIZE;
  const visible = filtered.slice(start, start + PAGE_SIZE);

  return (
    <div>
      <div className="page-header">
        <h2 className="page-header__title">使用记录</h2>
      </div>

      {error && (
        <div style={{ background: '#fef2f2', color: '#dc2626', padding: '10px 16px', borderRadius: 'var(--radius-btn)', marginBottom: 16, fontSize: 13 }}>
          {error}
          <button style={{ marginLeft: 12, background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: 12 }}
            onClick={() => setError('')}>关闭</button>
        </div>
      )}

      {!loadingUsage && (
        <>
          {/* Stats */}
          <div className="grid-4 mb-16">
            {[
              { label: '今日 Token 消耗', value: `${(todayTotal / 1000).toFixed(1)}K`, sub: '总量统计' },
              { label: '调用次数', value: `${records.length} 次`, sub: 'API 请求数' },
              { label: '活跃模型', value: `${[...new Set(records.map(r => r.model))].length} 个`, sub: [...new Set(records.map(r => r.model))].join(' · ') || '—' },
              { label: '记录总数', value: `${records.length} 条`, sub: '当前显示' },
            ].map((s, i) => (
              <div className="stat-card stat-card--blue" key={i}>
                <div className="stat-card__label">{s.label}</div>
                <div className="stat-card__value" style={{ fontSize: 20 }}>{s.value}</div>
                <div className="stat-card__sub stat-card__sub--muted">{s.sub}</div>
              </div>
            ))}
          </div>

          <div className="card">
            <div className="card__header">
              <span style={{ fontSize: 13 }}>调用记录</span>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <input className="form-input" type="text" placeholder="搜索模型或任务..."
                  style={{ width: 180, padding: '5px 10px', fontSize: 11 }}
                  value={search} onChange={e => { setSearch(e.target.value); setPage(0); }} />
                {(['today', '7d', '30d'] as Period[]).map(p => (
                  <button key={p}
                    className={`role-switcher__btn${period === p ? ' role-switcher__btn--active' : ''}`}
                    style={{ fontSize: 11, padding: '4px 10px' }}
                    onClick={() => setPeriod(p)}>
                    {periodLabels[p]}
                  </button>
                ))}
              </div>
            </div>
            <table className="data-table">
              <thead>
                <tr>
                  <th>模型</th>
                  <th>任务类型</th>
                  <th>时间</th>
                  <th style={{ width: 100 }}>Token 消耗</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((r, i) => {
                  return (
                    <tr key={r.id || i}>
                      <td style={{ fontWeight: 500 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <i className="fa fa-cube" style={{ color: 'var(--text-muted)', fontSize: 10 }} />
                          {r.model}
                        </div>
                      </td>
                      <td style={{ color: '#475569' }}>{r.task}</td>
                      <td style={{ color: 'var(--text-muted)', fontSize: 12 }}>{r.time}</td>
                      <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{r.tokens.toLocaleString()}</td>
                    </tr>
                  );
                })}
                {(filtered.length === 0 && records.length > 0) && (
                  <tr><td colSpan={4} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>无匹配记录</td></tr>
                )}
                {records.length === 0 && (
                  <tr><td colSpan={4} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>暂无使用记录</td></tr>
                )}
              </tbody>
            </table>
            {totalPages > 1 && (
              <div className="pagination" style={{ padding: '8px 0' }}>
                <button className="pagination__btn" onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0}>
                  <i className="fa fa-chevron-left" style={{ fontSize: 9 }} />
                </button>
                {Array.from({ length: totalPages }, (_, i) => (
                  <button key={i} className={`pagination__btn${page === i ? ' pagination__btn--active' : ''}`}
                    onClick={() => setPage(i)}>{i + 1}</button>
                ))}
                <button className="pagination__btn" onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))} disabled={page >= totalPages - 1}>
                  <i className="fa fa-chevron-right" style={{ fontSize: 9 }} />
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
