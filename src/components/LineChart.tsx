import React from 'react';

interface TrendPoint {
  date: string;
  value: number;
  highlight?: boolean;
}

interface TrendSeries {
  name: string;
  data: TrendPoint[];
  color: string;
  dashed?: boolean;
}

interface Props {
  data: TrendPoint[] | TrendSeries[];
  width?: number;
  height?: number;
  avgLabel?: string;
  growthLabel?: string;
}

function isMultiSeries(d: TrendPoint[] | TrendSeries[]): d is TrendSeries[] {
  return d.length > 0 && 'data' in d[0];
}

function toSeries(data: TrendPoint[] | TrendSeries[]): TrendSeries[] {
  if (isMultiSeries(data)) return data;
  return [{ name: '', data, color: '#dc2626' }];
}

export const LineChart: React.FC<Props> = ({ data, width = 440, height = 170, avgLabel, growthLabel }) => {
  const series = toSeries(data);
  const allPoints = series.flatMap(s => s.data);
  const maxVal = Math.max(...allPoints.map(d => d.value));
  const minVal = Math.min(...allPoints.map(d => d.value));
  const range = maxVal - minVal || 1;
  const padX = 8;
  const padTop = 8;
  const padBottom = 20;
  const chartH = height - padTop - padBottom;
  const w = width - padX * 2;

  const firstLen = series[0].data.length;
  const stepX = w / (firstLen - 1);

  const renderLine = (s: TrendSeries, si: number) => {
    const points = s.data.map((d, i) => {
      const x = padX + i * stepX;
      const y = padTop + ((maxVal - d.value) / range) * chartH;
      return { x, y, ...d };
    });

    const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ');
    const areaPath = `${linePath} L${points[points.length - 1].x},${padTop + chartH} L${points[0].x},${padTop + chartH} Z`;
    const dashArray = s.dashed ? '6,4' : undefined;

    return (
      <g key={si}>
        {!s.dashed && (
          <defs>
            <linearGradient id={`areaGrad-${si}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={s.color} stopOpacity="0.12" />
              <stop offset="100%" stopColor={s.color} stopOpacity="0" />
            </linearGradient>
          </defs>
        )}
        {!s.dashed && <path d={areaPath} fill={`url(#areaGrad-${si})`} />}
        <path d={linePath} fill="none" stroke={s.color} strokeWidth="2"
          strokeLinecap="round" strokeLinejoin="round"
          strokeDasharray={dashArray} />
        {points.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r="2.5"
            fill={p.highlight ? '#fff' : (i === points.length - 1 && !s.dashed ? s.color : '#fff')}
            stroke={p.highlight ? '#f59e0b' : s.color}
            strokeWidth="1.5" />
        ))}
      </g>
    );
  };

  return (
    <div>
      <div className="line-chart" style={{ height }}>
        <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: '100%' }} preserveAspectRatio="none">
          {[0, 1, 2, 3].map(i => (
            <line key={i} x1={padX} y1={padTop + (i / 3) * chartH} x2={width - padX} y2={padTop + (i / 3) * chartH} stroke="#e5e7eb" strokeDasharray="3,3" />
          ))}
          {series.map((s, i) => renderLine(s, i))}
        </svg>
      </div>
      <div className="line-chart__xlabels" style={{ padding: '2px 4px 0' }}>
        {series[0].data.map((d, i) => <span key={i}>{d.date}</span>)}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 6, minHeight: 18 }}>
        <div style={{ display: 'flex', gap: 8, fontSize: 10 }}>
          {avgLabel && <span style={{ color: '#6b7280' }}>{avgLabel}</span>}
          {growthLabel && <span style={{ color: '#22c55e' }}>{growthLabel}</span>}
        </div>
        {series.length > 1 && (
          <div style={{ display: 'flex', gap: 10, fontSize: 10 }}>
            {series.map((s, i) => (
              <span key={i} style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#6b7280' }}>
                <span style={{
                  width: 14, height: 0,
                  borderTop: s.dashed ? '1.5px dashed ' + s.color : '2px solid ' + s.color,
                  flexShrink: 0,
                }} />
                {s.name}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
