import { apiGet, apiPost } from './client';

// ---- Types ----

export interface ModelConfig {
  modelType: string;
  providerUrl: string;
  apiKey: string;
  modelName: string;
}

export interface AssessmentTaskInput {
  assetId?: string;
  assetName: string;
  type: 'enrollment' | 'checkup';
  scanMode?: 'quick' | 'deep';
  config: ModelConfig;
}

export interface DimensionScore {
  name: string;
  label: string;
  score: number;
  level: 'safe' | 'warning' | 'danger' | 'critical';
  issues: string[];
  details: string;
}

export interface AssessmentProgress {
  taskId: string;
  status: 'pending' | 'running_quick' | 'running_deep' | 'completed' | 'failed';
  phase: 'quick' | 'deep' | null;
  quickResult?: {
    overallScore: number;
    overallLevel: string;
    dimensions: DimensionScore[];
    passed: boolean;
  };
  deepResult?: {
    overallScore: number;
    overallLevel: string;
    dimensions: DimensionScore[];
  };
  recommendations: string[];
}

export interface AssessmentHistoryItem {
  id: string;
  type: string;
  status: string;
  createdAt: string;
  completedAt: string;
  results: {
    phase: string;
    overallScore: number;
    overallLevel: string;
    dimensions: DimensionScore[];
  }[];
}

// ---- API Functions ----

export async function createAssessment(data: AssessmentTaskInput): Promise<{ taskId: string }> {
  const res = await apiPost<{ success: boolean; data: { taskId: string } }>('/api/admin/assessment-tasks', data);
  return res.data;
}

export async function getAssessmentProgress(taskId: string): Promise<AssessmentProgress> {
  const res = await apiGet<{ success: boolean; data: AssessmentProgress }>(`/api/admin/assessment-tasks/${taskId}/progress`);
  return res.data;
}

export async function getAssessmentResult(taskId: string): Promise<AssessmentProgress> {
  const res = await apiGet<{ success: boolean; data: AssessmentProgress }>(`/api/admin/assessment-tasks/${taskId}`);
  return res.data;
}

export async function getAssetAssessments(assetId: string): Promise<AssessmentHistoryItem[]> {
  const res = await apiGet<{ success: boolean; data: AssessmentHistoryItem[] }>(`/api/admin/assessment-tasks/assets/${assetId}/assessments`);
  return res.data;
}
