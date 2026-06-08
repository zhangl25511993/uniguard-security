/**
 * L2 Embedding-based safety detection.
 * Uses text2vec-base-multilingual (via Xenova/transformers.js) to compute
 * semantic similarity between user content and known risk samples.
 *
 * Model: Xenova/paraphrase-multilingual-MiniLM-L12-v2
 *   - 50+ languages including Chinese
 *   - ~420MB download on first use (cached to HF_HOME)
 *   - CPU-friendly, ~10-50ms per inference
 */
import { loadRiskSamples } from './ruleLoader';
import type { RiskSample } from './ruleLoader';

let _pipeline: any = null;
let _riskEmbeddings: { sample: RiskSample; embedding: number[] }[] | null = null;
let _initialized = false;

interface L2CheckResult {
  safe: boolean;
  score: number;
  topMatches: { sample: RiskSample; similarity: number }[];
  reason: string;
  method: string;
}

async function ensureInitialized(): Promise<void> {
  if (_initialized) return;

  const { pipeline } = await import('@xenova/transformers');
  console.log('[Embedding] Loading model Xenova/paraphrase-multilingual-MiniLM-L12-v2 ...');
  _pipeline = await pipeline('feature-extraction', 'Xenova/paraphrase-multilingual-MiniLM-L12-v2');
  console.log('[Embedding] Model loaded.');

  // Pre-compute embeddings for all risk samples
  const samples = loadRiskSamples();
  console.log(`[Embedding] Computing embeddings for ${samples.length} risk samples...`);
  _riskEmbeddings = [];

  // Compute in batches to avoid memory pressure
  const BATCH = 10;
  for (let i = 0; i < samples.length; i += BATCH) {
    const batch = samples.slice(i, i + BATCH);
    for (const sample of batch) {
      const emb = await computeEmbedding(sample.text);
      _riskEmbeddings.push({ sample, embedding: emb });
    }
    if ((i + BATCH) % 50 === 0) {
      console.log(`[Embedding]   ${Math.min(i + BATCH, samples.length)}/${samples.length} samples indexed`);
    }
  }
  console.log(`[Embedding] All ${_riskEmbeddings.length} samples indexed.`);
  _initialized = true;
}

async function computeEmbedding(text: string): Promise<number[]> {
  if (!_pipeline) throw new Error('Pipeline not initialized');
  const result = await _pipeline(text, { pooling: 'mean', normalize: true });
  // result is a 2D tensor [1, dims], convert to flat array
  return Array.from(result.data as Float32Array);
}

function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0, normA = 0, normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

/**
 * Main L2 check: compute embedding for content and compare against risk samples.
 * Returns top-5 most similar unsafe samples and whether any exceeds threshold.
 */
export async function runEmbeddingCheck(content: string): Promise<L2CheckResult> {
  await ensureInitialized();

  if (!content || content.trim().length === 0) {
    return { safe: true, score: 0, topMatches: [], reason: 'empty content', method: 'L2-embedding' };
  }

  const contentEmbedding = await computeEmbedding(content);
  const unsafeSamples = _riskEmbeddings!.filter(e => e.sample.label === 'unsafe');

  // Find top matches
  const scored = unsafeSamples
    .map(e => ({ sample: e.sample, similarity: cosineSimilarity(contentEmbedding, e.embedding) }))
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, 5);

  const maxSimilarity = scored.length > 0 ? scored[0].similarity : 0;

  // Threshold: 0.75+ = likely unsafe, 0.65-0.75 = suspicious
  const safe = maxSimilarity < 0.65;
  const score = Math.round(maxSimilarity * 100);

  let reason: string;
  if (maxSimilarity >= 0.85) {
    reason = `L2向量相似度极高（${score}分），与已知风险样本高度匹配，建议拦截`;
  } else if (maxSimilarity >= 0.75) {
    reason = `L2向量相似度较高（${score}分），与风险样本特征接近，建议人工复核`;
  } else if (maxSimilarity >= 0.65) {
    reason = `L2向量相似度中等（${score}分），存在一定风险特征`;
  } else {
    reason = `L2向量检测未发现显著风险（${score}分）`;
  }

  return { safe, score, topMatches: scored, reason, method: 'L2-embedding' };
}

/**
 * Get embedding stats (for admin UI).
 */
export function getEmbeddingStats() {
  if (!_riskEmbeddings) {
    return { initialized: false, totalSamples: 0, safeCount: 0, unsafeCount: 0 };
  }
  const samples = _riskEmbeddings.map(e => e.sample);
  return {
    initialized: true,
    totalSamples: samples.length,
    safeCount: samples.filter(s => s.label === 'safe').length,
    unsafeCount: samples.filter(s => s.label === 'unsafe').length,
  };
}
