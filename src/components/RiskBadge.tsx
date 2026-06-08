import React from 'react';

interface RiskProps {
  level: 'high' | 'medium' | 'low';
}

const riskLabelMap = { high: '高风险', medium: '中风险', low: '低风险' };

export const RiskBadge: React.FC<RiskProps> = ({ level }) => (
  <span className={`risk-badge risk-badge--${level}`}>{riskLabelMap[level]}</span>
);

interface StatusProps {
  status: 'pending' | 'reviewing' | 'resolved' | 'ignored';
}

const statusLabelMap = { pending: '待处置', reviewing: '审核中', resolved: '已处置', ignored: '已忽略' };

export const StatusBadge: React.FC<StatusProps> = ({ status }) => (
  <span className={`risk-badge risk-badge--${status}`}>{statusLabelMap[status]}</span>
);
