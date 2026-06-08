/**
 * Export utilities — CSV / JSON download helpers.
 */
type Column<T> = { header: string; key: keyof T };

export function downloadCSV<T extends Record<string, any>>(filename: string, columns: Column<T>[], data: T[]) {
  const header = columns.map(c => escapeCSV(c.header)).join(',');
  const rows = data.map(row => columns.map(c => escapeCSV(String(row[c.key] ?? ''))).join(','));
  downloadBlob(filename + '.csv', '﻿' + [header, ...rows].join('\n'), 'text/csv;charset=utf-8');
}

export function downloadJSON(filename: string, data: any) {
  downloadBlob(filename + '.json', JSON.stringify(data, null, 2), 'application/json');
}

function escapeCSV(cell: string): string {
  if (cell.includes(',') || cell.includes('"') || cell.includes('\n')) {
    return `"${cell.replace(/"/g, '""')}"`;
  }
  return cell;
}

function downloadBlob(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
