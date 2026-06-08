import { apiGet, apiPost } from './client';

// Matches RuleCheckResult from server/src/safety/ruleEngine.ts
export interface RuleCheckResult {
  safe: boolean;
  score: number;
  triggers: string[];
  reason: string;
}

// Matches SafetyResult from server/src/safety/safetyPipeline.ts
export interface SafetyResult {
  inputResult: { safe: boolean; score: number; triggers?: string[]; reason: string; method: string };
  outputResult?: { safe: boolean; score: number; triggers?: string[]; reason: string; method: string };
}

export interface SafetyCheckResponse {
  success: boolean;
  data: {
    input: SafetyResult['inputResult'];
    output: SafetyResult['outputResult'] | null;
    bidirectional: boolean;
  };
  timestamp: string;
}

export interface SafetyHealth {
  ok: boolean;
  ruleEngine: string;
  modelAvailable: boolean;
  modelName: string;
  ollamaUrl: string;
}

// Full pipeline check (input + optional output)
export async function checkSafety(input: string, output?: string, forceModelCheck?: boolean) {
  return apiPost<SafetyCheckResponse>('/api/safety/check', {
    input,
    output,
    forceModelCheck,
  });
}

// Quick rule-engine-only check
export async function quickCheck(content: string) {
  return apiPost<{ success: boolean; data: RuleCheckResult; method: string }>(
    '/api/safety/check-input',
    { content }
  );
}

// Health check
export async function getSafetyHealth() {
  return apiGet<SafetyHealth>('/api/safety/health');
}
