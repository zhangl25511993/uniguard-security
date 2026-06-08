import React from 'react';

interface Segment {
  name: string;
  pct: number;
  color: string;
}

interface Props {
  data: Segment[];
  total: string;
  size?: number;
  thickness?: number;
}

export const DonutChart: React.FC<Props> = ({ data, total, size = 120, thickness = 14 }) => {
  const r = (size - thickness) / 2;
  const circumference = 2 * Math.PI * r;
  const center = size / 2;

  let offset = 0;

  return (
    <div className="donut-chart">
      <svg viewBox={`0 0 ${size} ${size}`} style={{ width: size, height: size, flexShrink: 0 }}>
        <circle cx={center} cy={center} r={r} fill="none" stroke="#e2e8f0" strokeWidth={thickness} />
        {data.map((seg, i) => {
          const dashLen = (seg.pct / 100) * circumference;
          const segEl = (
            <circle key={i} cx={center} cy={center} r={r} fill="none" stroke={seg.color}
              strokeWidth={thickness} strokeDasharray={`${dashLen} ${circumference}`}
              strokeDashoffset={-offset} transform={`rotate(-90 ${center} ${center})`}
              strokeLinecap="round" />
          );
          offset += dashLen;
          return segEl;
        })}
        <text x={center} y={center + 1} textAnchor="middle" fontSize="16" fontWeight="700" fill="#1e293b" dominantBaseline="middle">{total}</text>
      </svg>
      <div className="donut-chart__legend">
        {data.map((seg, i) => (
          <div key={i} className="donut-chart__legend-item">
            <span className="donut-chart__legend-dot" style={{ background: seg.color }} />
            {seg.name} {seg.pct}%
          </div>
        ))}
      </div>
    </div>
  );
};
