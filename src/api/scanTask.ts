import { apiGet, apiPost } from './client';

export interface ScanTarget {
  ip: string;
  ports: string;
}

export interface ScanTaskInput {
  name: string;
  type?: string;
  targets: ScanTarget[];
}

export interface ScanTaskItem {
  id: string;
  name: string;
  type: string;
  status: string;
  config_json?: string;
  found_count: number;
  coverage?: string;
  duration?: string;
  created_at: string;
  completed_at?: string;
}

export async function getScanTasks(): Promise<ScanTaskItem[]> {
  const res = await apiGet('/api/admin/scan-tasks');
  return res.data || [];
}

export async function createScanTask(data: ScanTaskInput): Promise<{
  task: ScanTaskItem;
  targets: any[];
  results: any[];
  assets: any[];
}> {
  const res = await apiPost('/api/admin/scan-tasks', data);
  return res.data;
}

export async function getScanTaskDetail(id: string): Promise<{
  task: ScanTaskItem;
  targets: any[];
  results: any[];
}> {
  const res = await apiGet('/api/admin/scan-tasks/' + id);
  return res.data;
}
