import { apiPost } from './client';

export interface McpToolAssessment {
  name: string;
  description: string;
  risks: { level: 'critical' | 'high' | 'medium' | 'low'; label: string }[];
  safeScore: number;
}

export interface McpScanResult {
  url: string;
  reachable: boolean;
  authenticated: boolean;
  tools: McpToolAssessment[];
  overallScore: number;
  overallLevel: 'safe' | 'warning' | 'danger' | 'critical';
  issues: string[];
  recommendations: string[];
  timestamp: string;
}

export interface McpScanResponse {
  success: boolean;
  data: McpScanResult;
}

export async function runMcpScan(url: string) {
  return apiPost<McpScanResponse>('/api/admin/mcp-scan', { url });
}
