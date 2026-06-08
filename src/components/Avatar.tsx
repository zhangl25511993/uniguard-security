import React from 'react';

interface Props {
  name: string;
  danger?: boolean;
  size?: number;
}

export const Avatar: React.FC<Props> = ({ name, danger, size = 28 }) => (
  <div
    className={`avatar${danger ? ' avatar--danger' : ''}`}
    style={{ width: size, height: size, fontSize: size * 0.4 }}
  >
    {name[0]}
  </div>
);
