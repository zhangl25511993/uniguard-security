export interface Admin {
  id: number;
  username: string;
  password_hash: string;
  created_at: string;
}

export interface BigKey {
  id: number;
  model_name: string;
  provider_url: string;
  api_key_enc: string;
  daily_quota: number;
  status: 'active' | 'exhausted' | 'disabled';
  created_at: string;
}

export interface User {
  id: number;
  name: string;
  department: string;
  email: string | null;
  status: 'active' | 'frozen';
  created_at: string;
}

export interface SmallKey {
  id: number;
  key_prefix: string;
  big_key_id: number;
  user_id: number;
  daily_quota: number;
  expire_date: string;
  status: 'active' | 'frozen' | 'expired';
  created_at: string;
}

export interface SmallKeyWithDetails extends SmallKey {
  model_name: string;
  employee_name: string;
  department: string;
}

export interface UsageRecord {
  id: number;
  small_key_id: number;
  user_id: number;
  model_name: string;
  prompt_tokens: number;
  completion_tokens: number;
  timestamp: string;
}

export interface AuditLog {
  id: number;
  operator: string;
  action: string;
  target: string;
  detail: string;
  created_at: string;
}

export interface StatsOverview {
  todayTokens: number;
  activeUsers: number;
  totalUsers: number;
  modelCount: number;
  alertCount: number;
}

export interface TrendPoint {
  date: string;
  value: number;
}
