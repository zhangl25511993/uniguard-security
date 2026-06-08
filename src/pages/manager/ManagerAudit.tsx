import React from 'react';
import { StatCard } from '../../components/StatCard';
import { auditStats, auditLogs } from '../../data/mock';

export const ManagerAudit: React.FC = () => (
  <div>
    <div className="page-header">
      <h2 className="page-header__title">使用审计</h2>
    </div>

    <div className="flex-row mb-16" style={{ alignItems: 'center' }}>
      <select className="form-select"><option>最近 7 天</option></select>
      <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>2026/05/27 — 2026/06/02</span>
      <span style={{ flex: 1 }} />
      <button className="btn btn--outline">导出报告</button>
    </div>

    <div className="grid-4 mb-16">
      {auditStats.map((s, i) => (
        <StatCard key={i} {...s} />
      ))}
    </div>

    <div className="card">
      <div className="card__header">操作日志</div>
      <table className="data-table">
        <thead>
          <tr><th>时间</th><th>操作人</th><th>操作类型</th><th>详情</th></tr>
        </thead>
        <tbody>
          {auditLogs.map((log, i) => (
            <tr key={i}>
              <td style={{ color: 'var(--text-muted)' }}>{log.time}</td>
              <td>{log.operator}</td>
              <td>
                <span className="risk-badge" style={{ background: log.typeColor + '1a', color: log.typeColor }}>
                  {log.type}
                </span>
              </td>
              <td style={{ fontSize: 11, color: '#475569' }}>{log.detail}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>
);
