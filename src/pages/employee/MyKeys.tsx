import React, { useState, useEffect } from 'react';
import { getEmployeeKeys } from '../../api/employee';

interface EmployeeKey {
  id?: number;
  model: string;
  model_name?: string;
  key_prefix?: string;
  keyPrefix?: string;
  quota: number;
  daily_quota?: number;
  used: number;
  status?: string;
}

export const MyKeys: React.FC = () => {
  const [keys, setKeys] = useState<EmployeeKey[]>([]);
  const [loadingKeys, setLoadingKeys] = useState(true);
  const [error, setError] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const loadKeys = async () => {
    setLoadingKeys(true);
    setError('');
    try {
      const data = await getEmployeeKeys();
      const mapped: EmployeeKey[] = (Array.isArray(data) ? data : []).map((k: any) => ({
        model: k.model_name || k.model || '—',
        key_prefix: k.key_prefix || k.keyPrefix || '',
        quota: k.daily_quota || k.quota || 0,
        used: k.used || 0,
        status: k.status,
      }));
      setKeys(mapped);
    } catch (err: any) {
      setError(err?.message || '加载 Key 数据失败');
      setKeys([]);
    } finally {
      setLoadingKeys(false);
    }
  };

  useEffect(() => {
    loadKeys();
  }, []);

  const handleCopy = (key: string) => {
    navigator.clipboard.writeText(key);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  if (loadingKeys) {
    return <div className="page-loading">加载中...</div>;
  }

  const totalQuota = keys.reduce((s, k) => s + k.quota, 0);
  const totalUsed = keys.reduce((s, k) => s + k.used, 0);
  const usagePct = totalQuota > 0 ? Math.round((totalUsed / totalQuota) * 100) : 0;

  return (
    <div>
      <div className="page-header">
        <h2 className="page-header__title">我的 Key</h2>
      </div>

      {error && (
        <div style={{ background: '#fef2f2', color: '#dc2626', padding: '10px 16px', borderRadius: 'var(--radius-btn)', marginBottom: 16, fontSize: 13 }}>
          {error}
          <button style={{ marginLeft: 12, background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: 12 }}
            onClick={() => setError('')}>关闭</button>
        </div>
      )}

      {!loadingKeys && keys.length > 0 && (
        <>
          {/* Summary stats */}
          <div className="grid-2 mb-16">
            <div className="stat-card stat-card--blue">
              <div className="stat-card__label">已分配 Key</div>
              <div className="stat-card__value" style={{ fontSize: 20 }}>{keys.length} 个</div>
              <div className="stat-card__sub stat-card__sub--muted">
                覆盖 {[...new Set(keys.map(k => k.model))].join(' · ')} 模型
              </div>
            </div>
            <div className="stat-card stat-card--blue">
              <div className="stat-card__label">日配额消耗</div>
              <div className="stat-card__value" style={{ fontSize: 20 }}>{(totalUsed / 1000).toFixed(1)}K</div>
              <div className="stat-card__sub stat-card__sub--muted">
                日配额 {Math.round(totalQuota / 1000)}K · 已用 {usagePct}%
              </div>
            </div>
          </div>

          {/* Total usage bar */}
          <div className="card mb-16">
            <div className="card__header" style={{ fontSize: 13 }}>配额使用总览</div>
            <div className="card__body">
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 13 }}>
                <span style={{ color: 'var(--text-secondary)' }}>
                  已使用 <strong style={{ color: '#111827' }}>{(totalUsed / 1000).toFixed(0)}K</strong> / {Math.round(totalQuota / 1000)}K
                </span>
                <span style={{ fontWeight: 600, color: usagePct > 90 ? 'var(--red)' : usagePct > 70 ? 'var(--orange)' : 'var(--green)' }}>{usagePct}%</span>
              </div>
              <div className="quota-bar">
                <div className="quota-bar__fill" style={{ width: `${usagePct}%`, background: usagePct > 90 ? 'var(--red)' : usagePct > 70 ? 'var(--orange)' : '#dc2626' }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, fontSize: 10, color: 'var(--text-muted)' }}>
                <span>每日 0:00 重置</span>
                <span>剩余 {Math.round((totalQuota - totalUsed) / 1000)}K</span>
              </div>
            </div>
          </div>

          {/* Key cards */}
          <div className="flex-col" style={{ gap: 12 }}>
            {keys.map((key, i) => {
              const pct = key.quota > 0 ? Math.round((key.used / key.quota) * 100) : 0;
              const barColor = pct > 90 ? 'var(--red)' : pct > 70 ? 'var(--orange)' : 'var(--primary)';
              const keyStr = key.key_prefix || `sk-...${String(i).slice(-4)}`;
              return (
                <div className="card" key={i}>
                  <div className="card__body" style={{ padding: '16px 20px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                          <span style={{ fontSize: 14, fontWeight: 600, color: '#111827' }}>{key.model}</span>
                          <span className={`tag tag--${pct > 90 ? 'red' : pct > 70 ? 'orange' : 'green'}`}>
                            {pct > 90 ? '配额紧张' : pct > 70 ? '正常使用' : '充足'}
                          </span>
                        </div>
                        <code style={{ fontSize: 11, color: 'var(--text-secondary)', background: '#f9fafb', padding: '2px 6px', borderRadius: 4 }}>
                          {keyStr}
                        </code>
                      </div>
                      <button className={`btn ${copiedKey === keyStr ? 'btn--primary' : 'btn--outline'}`}
                        style={{ fontSize: 11, padding: '5px 12px' }}
                        onClick={() => handleCopy(keyStr)}>
                        <i className={`fa fa-${copiedKey === keyStr ? 'check' : 'copy'}`} style={{ fontSize: 10 }} />
                        {copiedKey === keyStr ? '已复制' : '复制'}
                      </button>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 6 }}>
                      <span style={{ color: 'var(--text-secondary)' }}>
                        已用 <strong style={{ color: '#374151' }}>{Math.round(key.used / 1000)}K</strong> / 日配额 {Math.round(key.quota / 1000)}K
                      </span>
                      <span style={{ fontWeight: 600, color: barColor }}>{pct}%</span>
                    </div>
                    <div className="quota-bar quota-bar--sm" style={{ height: 8 }}>
                      <div className="quota-bar__fill" style={{ width: `${pct}%`, background: barColor }} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {!loadingKeys && keys.length === 0 && (
        <div style={{ textAlign: 'center', padding: 60, color: 'var(--text-muted)' }}>
          <i className="fa fa-key" style={{ fontSize: 48, marginBottom: 16 }} />
          <p>暂无分配的 Key</p>
        </div>
      )}
    </div>
  );
};
