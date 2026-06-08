import React from 'react';

interface Props {
  label: string;
  value: string | number;
  sub: string;
  accent: 'blue' | 'orange' | 'red' | 'green';
  extra?: React.ReactNode;
  onClick?: () => void;
}

export const StatCard: React.FC<Props> = ({ label, value, sub, accent, extra, onClick }) => {
  const subClass =
    sub.startsWith('↑') ? 'stat-card__sub--up' :
    sub.includes('高风险') || sub.includes('需立即') ? 'stat-card__sub--danger' :
    'stat-card__sub--muted';

  return (
    <div
      className={`stat-card stat-card--${accent}`}
      onClick={onClick}
      style={onClick ? { cursor: 'pointer' } : undefined}
      title={onClick ? '点击跳转' : undefined}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div className="stat-card__label">{label}</div>
          <div className="stat-card__value">{value}</div>
          <div className={`stat-card__sub ${subClass}`}>{sub}</div>
        </div>
        {extra && <div>{extra}</div>}
      </div>
    </div>
  );
};
