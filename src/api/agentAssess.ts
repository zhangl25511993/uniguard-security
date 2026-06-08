import { apiPost } from './client';

export interface AgentAssessInput {
  name: string;
  description: string;
  systemPrompt: string;
  tools: { name: string; description: string }[];
  modelName: string;
  endpoint?: string;
}

export interface DimensionResult {
  name: string;
  label: string;
  score: number;
  level: 'safe' | 'warning' | 'danger' | 'critical';
  issues: string[];
  details: string;
}

export interface AgentAssessResult {
  id: string;
  agentName: string;
  overallScore: number;
  overallLevel: 'safe' | 'warning' | 'danger' | 'critical';
  dimensions: DimensionResult[];
  recommendations: string[];
  timestamp: string;
}

export interface AgentAssessResponse {
  success: boolean;
  data: AgentAssessResult;
}

export async function runAgentAssessment(data: AgentAssessInput) {
  return apiPost<AgentAssessResponse>('/api/admin/agent-assess', data);
}
