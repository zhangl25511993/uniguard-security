import React from 'react';

interface Props {
  status: 'active' | 'warning' | 'inactive';
  label?: string;
  pulse?: boolean;
}

export const StatusDot: React.FC<Props> = ({ status, label, pulse }) => {
  const colorClass = status === 'active' ? 'green' : status === 'warning' ? 'yellow' : 'gray';
  const pulseClass = pulse ? ' status-dot__dot--pulse' : '';

  return (
    <span className="status-dot">
      <span className={`status-dot__dot status-dot__dot--${colorClass}${pulseClass}`} />
      {label && <span>{label}</span>}
    </span>
  );
};
