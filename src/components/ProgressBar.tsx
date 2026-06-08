import React from 'react';

interface Props {
  pct: number;
  color?: string;
  showLabel?: boolean;
  height?: number;
}

export const ProgressBar: React.FC<Props> = ({ pct, color = '#dc2626', showLabel = true, height = 6 }) => (
  <div className="progress">
    <div className="progress__track" style={{ height }}>
      <div className="progress__fill" style={{ width: `${pct}%`, background: color }} />
    </div>
    {showLabel && <span className="progress__label">{pct}%</span>}
  </div>
);
