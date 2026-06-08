import { apiGet, apiPost, apiPut, apiDelete } from './client';

export const login = (username: string, password: string) =>
  apiPost<{ token: string; username: string }>('/api/auth/login', { username, password });

export const loginEmployee = (username: string, password: string) =>
  apiPost<{ token: string; username: string; user_id: number; role: string }>('/api/auth/login-employee', { username, password });

export const logout = () => apiPost('/api/auth/logout');

export const getBigKeys = () => apiGet('/api/admin/big-keys');
export const createBigKey = (data: { model_name: string; provider_url: string; api_key: string; daily_quota: number }) =>
  apiPost('/api/admin/big-keys', data);
export const updateBigKey = (id: number, data: any) => apiPut(`/api/admin/big-keys/${id}`, data);
export const deleteBigKey = (id: number) => apiDelete(`/api/admin/big-keys/${id}`);

export const getAllSmallKeys = () => apiGet('/api/admin/small-keys/list');
export const distributeKeys = (data: { big_key_id: number; user_ids: number[]; daily_quota: number; expire_days: number }) =>
  apiPost('/api/admin/small-keys/distribute', data);
export const freezeSmallKey = (id: number) => apiPost(`/api/admin/small-keys/${id}/freeze`);
export const unfreezeSmallKey = (id: number) => apiPost(`/api/admin/small-keys/${id}/unfreeze`);
export const revokeSmallKey = (id: number) => apiDelete(`/api/admin/small-keys/${id}`);

export const getUsers = () => apiGet('/api/admin/users');
export const createUser = (data: { name: string; department: string; email?: string }) =>
  apiPost('/api/admin/users', data);
export const updateUser = (id: number, data: any) => apiPut(`/api/admin/users/${id}`, data);
export const freezeUser = (id: number) => apiPost(`/api/admin/users/${id}/freeze`);
export const unfreezeUser = (id: number) => apiPost(`/api/admin/users/${id}/unfreeze`);

export const getOverviewStats = () => apiGet('/api/admin/stats/overview');
export const getTrend = (days = 7) => apiGet(`/api/admin/stats/trend?days=${days}`);
export const getDashboardData = () => apiGet<DashboardData>('/api/admin/stats/dashboard');
export const getAuditLogs = () => apiGet('/api/admin/audit-logs');

// Risk management
export const getRiskStats = () => apiGet('/api/admin/risks/stats');
export const getRiskAlerts = (level?: string, status?: string) => {
  const params = new URLSearchParams();
  if (level) params.set('level', level);
  if (status) params.set('status', status);
  const qs = params.toString();
  return apiGet(`/api/admin/risks${qs ? `?${qs}` : ''}`);
};
export const getRiskById = (id: string) => apiGet(`/api/admin/risks/${id}`);
export const handleRisk = (id: string, action: string, note?: string) =>
  apiPost(`/api/admin/risks/${id}/handle`, { action, note });
export const runRiskScan = () => apiPost('/api/admin/risks/scan');

// Rule policy management
export const getRuleStats = () => apiGet('/api/admin/rules/stats');
export const getSensitiveWords = (params?: { search?: string; category?: string; severity?: string; page?: number; limit?: number }) => {
  const qs = new URLSearchParams();
  if (params?.search) qs.set('search', params.search);
  if (params?.category) qs.set('category', params.category);
  if (params?.severity) qs.set('severity', params.severity);
  if (params?.page) qs.set('page', String(params.page));
  if (params?.limit) qs.set('limit', String(params.limit));
  const s = qs.toString();
  return apiGet(`/api/admin/rules/sensitive-words${s ? `?${s}` : ''}`);
};
export const getOwaspPayloads = (params?: { search?: string; severity?: string; page?: number; limit?: number }) => {
  const qs = new URLSearchParams();
  if (params?.search) qs.set('search', params.search);
  if (params?.severity) qs.set('severity', params.severity);
  if (params?.page) qs.set('page', String(params.page));
  if (params?.limit) qs.set('limit', String(params.limit));
  const s = qs.toString();
  return apiGet(`/api/admin/rules/owasp-payloads${s ? `?${s}` : ''}`);
};
export const getDataLeakPatterns = () => apiGet('/api/admin/rules/data-leak-patterns');
export const getContentCategories = () => apiGet('/api/admin/rules/content-categories');

export interface DashboardData {
  stats: { label: string; value: string | number; sub: string; accent: 'blue' | 'orange' | 'red' | 'green' }[];
  enterpriseQuota: { used: number; quota: number };
  departmentQuotas: { name: string; used: number; quota: number; users: { name: string; usage: number; abnormal: boolean }[] }[];
  modelUsages: { name: string; pct: number; color: string }[];
  todoItems: { id: string; type: 'alert' | 'overuse' | 'expire' | 'review'; title: string; detail: string; time: string; urgent: boolean }[];
}

