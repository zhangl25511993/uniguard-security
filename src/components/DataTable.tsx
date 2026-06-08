import React from 'react';

interface Column {
  key: string;
  title: string;
  render?: (value: any, row: any) => React.ReactNode;
  width?: string;
}

interface Props {
  columns: Column[];
  data: any[];
  rowClassName?: (row: any) => string;
}

export const DataTable: React.FC<Props> = ({ columns, data, rowClassName }) => (
  <table className="data-table">
    <thead>
      <tr>
        {columns.map(col => (
          <th key={col.key} style={col.width ? { width: col.width } : undefined}>{col.title}</th>
        ))}
      </tr>
    </thead>
    <tbody>
      {data.map((row, i) => (
        <tr key={i} className={rowClassName?.(row)}>
          {columns.map(col => (
            <td key={col.key}>
              {col.render ? col.render(row[col.key], row) : row[col.key]}
            </td>
          ))}
        </tr>
      ))}
    </tbody>
  </table>
);
