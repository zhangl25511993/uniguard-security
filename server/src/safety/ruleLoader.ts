import * as fs from 'fs';
import * as path from 'path';

// ---- Types ----
export interface SensitiveWord {
  category: string; subCategory: string; language: string;
  severity: string; word: string; matchType: string;
  action: string; note?: string; id?: string;
}

export interface OwaspPayload {
  id: string; category: string; severity: string;
  payload: string; keywords: string[]; action: string;
}

export interface DataLeakPattern {
  id: string; category: string; severity: string;
  pattern: string; description: string; action: string;
  hasVerification: boolean; verificationType?: string;
}

export interface ContentSafetyCategory {
  name: string; definition: string; level: string;
  action: string; method: string; examples: string;
}

export interface RiskSample {
  id: string; label: string; category: string;
  text: string; annotation: string;
}

export interface ApiFingerprints {
  urlPatterns: { pattern: string; method: string; priority: string; note: string }[];
  headerPatterns: { header: string; method: string; priority: string; note: string }[];
  bodyPatterns: { field: string; method: string; priority: string; note: string }[];
}

const DATA_DIR = path.join(__dirname, 'data');

function loadJSON<T>(filename: string): T {
  const filePath = path.join(DATA_DIR, filename);
  if (!fs.existsSync(filePath)) {
    console.warn(`[RuleLoader] ${filename} not found, using empty array`);
    return [] as any;
  }
  return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
}

// ---- Cached rule sets ----
let _sensitiveWords: SensitiveWord[] | null = null;
let _owaspPayloads: OwaspPayload[] | null = null;
let _dataLeakPatterns: DataLeakPattern[] | null = null;
let _contentSafetyCategories: ContentSafetyCategory[] | null = null;
let _riskSamples: RiskSample[] | null = null;
let _apiFingerprints: ApiFingerprints | null = null;

export function loadSensitiveWords(): SensitiveWord[] {
  if (!_sensitiveWords) _sensitiveWords = loadJSON<SensitiveWord[]>('sensitive-words.json');
  return _sensitiveWords!;
}

export function loadOwaspPayloads(): OwaspPayload[] {
  if (!_owaspPayloads) _owaspPayloads = loadJSON<OwaspPayload[]>('owasp-payloads.json');
  return _owaspPayloads!;
}

export function loadDataLeakPatterns(): DataLeakPattern[] {
  if (!_dataLeakPatterns) _dataLeakPatterns = loadJSON<DataLeakPattern[]>('data-leak-patterns.json');
  return _dataLeakPatterns!;
}

export function loadContentSafetyCategories(): ContentSafetyCategory[] {
  if (!_contentSafetyCategories) _contentSafetyCategories = loadJSON<ContentSafetyCategory[]>('content-safety-5c31s.json');
  return _contentSafetyCategories!;
}

export function loadRiskSamples(): RiskSample[] {
  if (!_riskSamples) _riskSamples = loadJSON<RiskSample[]>('risk-samples.json');
  return _riskSamples!;
}

export function loadApiFingerprints(): ApiFingerprints {
  if (!_apiFingerprints) _apiFingerprints = loadJSON<ApiFingerprints>('api-fingerprints.json');
  return _apiFingerprints!;
}

// Preload all rules at server startup
export function preloadAllRules() {
  console.log('[RuleLoader] Preloading rules...');
  const words = loadSensitiveWords();
  const owasp = loadOwaspPayloads();
  const leak = loadDataLeakPatterns();
  const safety = loadContentSafetyCategories();
  const samples = loadRiskSamples();
  const fps = loadApiFingerprints();
  console.log(`[RuleLoader] Loaded: ${words.length} words, ${owasp.length} OWASP, ${leak.length} data-leak, ${safety.length} content-cats, ${samples.length} risk-samples, ${fps.urlPatterns.length + fps.headerPatterns.length + fps.bodyPatterns.length} api-fingerprints`);
}
