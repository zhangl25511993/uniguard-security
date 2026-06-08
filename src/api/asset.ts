import { apiGet, apiPost, apiPut, apiDelete } from './client';

export interface AssetItem {
  id: string;
  name: string;
  type: string;
  department: string;
  owner: string;
  model_type?: string;
  model_name?: string;
  provider_url?: string;
  api_key_enc?: string;
  endpoint?: string;
  status: string;
  risk_level: string;
  assess_score: number;
  discover_method: string;
  last_seen: string;
  created_at: string;
  updated_at: string;
}

export async function getAssets(params?: Record<string, string>): Promise<AssetItem[]> {
  const qs = params ? '?' + new URLSearchParams(params).toString() : '';
  const res = await apiGet('/api/admin/assets' + qs);
  return res.data || [];
}

export async function getAsset(id: string): Promise<AssetItem> {
  const res = await apiGet('/api/admin/assets/' + id);
  return res.data;
}

export async function createAsset(data: Partial<AssetItem>): Promise<AssetItem> {
  const res = await apiPost('/api/admin/assets', data);
  return res.data;
}

export async function updateAsset(id: string, data: Partial<AssetItem>): Promise<void> {
  await apiPut('/api/admin/assets/' + id, data);
}

export async function deleteAsset(id: string): Promise<void> {
  await apiDelete('/api/admin/assets/' + id);
}
