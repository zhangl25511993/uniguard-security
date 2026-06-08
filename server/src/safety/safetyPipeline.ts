import { runRuleCheck, RuleCheckResult } from './ruleEngine';
import { runEmbeddingCheck } from './embeddingService';
import { checkContentSafety, isModelAvailable } from './modelClient';

export interface SafetyResult {
  inputResult: { safe: boolean; score: number; triggers?: string[]; reason: string; method: string };
  outputResult?: { safe: boolean; score: number; triggers?: string[]; reason: string; method: string };
}

async function checkSingle(content: string): Promise<SafetyResult['inputResult']> {
  // L1: Rule engine (always runs, < 1ms)
  const l1 = runRuleCheck(content);

  // If L1 is clearly safe or clearly dangerous, skip L2
  if (l1.score >= 80) {
    return { safe: false, score: l1.score, triggers: l1.triggers, reason: l1.reason, method: 'L1-rule-engine' };
  }
  if (l1.score < 30) {
    return { safe: true, score: l1.score, triggers: l1.triggers, reason: l1.reason, method: 'L1-rule-engine' };
  }

  // L2: Embedding similarity check (10-50ms)
  try {
    const l2 = await runEmbeddingCheck(content);
    const combinedScore = Math.max(l1.score, l2.score);
    const combinedSafe = combinedScore < 50;

    if (l2.score >= 75) {
      return {
        safe: false,
        score: combinedScore,
        triggers: l1.triggers,
        reason: l2.reason,
        method: 'L1-rule-engine + L2-embedding',
      };
    }

    if (combinedScore < 40) {
      return {
        safe: true,
        score: combinedScore,
        triggers: l1.triggers,
        reason: 'L1+L2综合检测未发现显著风险',
        method: 'L1-rule-engine + L2-embedding',
      };
    }

    // L2 is in the middle range (40-74), try L3 if available
    const modelAvailable = await isModelAvailable();
    if (modelAvailable) {
      try {
        const l3 = await checkContentSafety(content, 'input');
        const finalScore = Math.max(l1.score, l2.score, l3.score);
        return {
          safe: l3.safe,
          score: finalScore,
          triggers: l1.triggers,
          reason: l3.score > l2.score ? l3.reason : l2.reason,
          method: 'L1-rule + L2-embedding + L3-model',
        };
      } catch {
        // L3 failed, fall through to L2 result
      }
    }

    return {
      safe: combinedSafe,
      score: combinedScore,
      triggers: l1.triggers,
      reason: l2.reason + ' (L3模型不可用，仅L1+L2判断)',
      method: 'L1-rule-engine + L2-embedding',
    };
  } catch (err) {
    // L2 failed, fall back to L1 only
    console.warn('[SafetyPipeline] L2 check failed, falling back to L1:', err);
    return {
      safe: l1.safe,
      score: l1.score,
      triggers: l1.triggers,
      reason: l1.reason + ' (L2不可用)',
      method: 'L1-rule-engine (L2 fallback)',
    };
  }
}

export async function runSafetyPipeline(
  input: string,
  output?: string,
  _options?: { forceModelCheck?: boolean }
): Promise<SafetyResult> {
  const inputResult = await checkSingle(input);

  let outputResult: SafetyResult['outputResult'] | undefined;
  if (output) {
    outputResult = await checkSingle(output);
  }

  return { inputResult, outputResult };
}
