import React from 'react';

interface BarItem {
  name: string;
  usage: number;
  abnormal: boolean;
}

interface Props {
  data: BarItem[];
  maxVal?: number;
  unit?: string;
}

export const HorizontalBar: React.FC<Props> = ({ data, maxVal, unit = 'K' }) => {
  const max = maxVal || Math.max(...data.map(d => d.usage));

  return (
    <div className="flex-col" style={{ gap: 8 }}>
      {data.map((item, i) => (
        <div className="hbar" key={i}>
          <span className="hbar__label">{item.name}</span>
          <div className="hbar__track">
            <div
              className={`hbar__fill${item.abnormal ? ' hbar__fill--warn' : ''}`}
              style={{ width: `${(item.usage / max) * 100}%` }}
            />
          </div>
          <span className="hbar__value">{item.usage}{unit}</span>
        </div>
      ))}
    </div>
  );
};
