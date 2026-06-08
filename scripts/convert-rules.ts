/**
 * MD-to-JSON rule converter for Uniguard L1 Rule Engine
 * Reads security MD documents and generates structured JSON rule files.
 * Run: cd server && npx tsx ../scripts/convert-rules.ts
 */
import * as fs from 'fs';
import * as path from 'path';

import { fileURLToPath } from 'url';
const DESKTOP = 'C:/Users/张琳/Desktop';
const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.join(SCRIPT_DIR, '..', 'server', 'src', 'safety', 'data');

// ---- Utilities ----

function readFile(name: string): string {
  return fs.readFileSync(path.join(DESKTOP, name), 'utf-8');
}

function ensureOutDir() {
  if (!fs.existsSync(OUT_DIR)) {
    fs.mkdirSync(OUT_DIR, { recursive: true });
  }
}

// Parse pipe-delimited table lines, skip header row
function parseTable(mdText: string, startMarker?: string): string[][] {
  const lines = mdText.split('\n');
  let started = startMarker ? false : true;
  const rows: string[][] = [];

  for (const line of lines) {
    if (startMarker && !started) {
      if (line.includes(startMarker)) { started = true; }
      continue;
    }
    const trimmed = line.trim();
    if (!trimmed.startsWith('|')) continue;
    // Skip separator lines like |----|----|
    if (/^\|[\s\-:]+\|$/.test(trimmed) || /^\|[-|:\s]+\|$/.test(trimmed)) continue;

    const cells = trimmed
      .replace(/^\|/, '')
      .replace(/\|$/, '')
      .split('|')
      .map(c => c.trim().replace(/`/g, ''));
    if (cells.length >= 2 && cells[0]) {
      rows.push(cells);
    }
  }
  return rows;
}

// ---- 1. Sensitive Word Library (from multiple sources) ----
function convertSensitiveWords() {
  const allWords: any[] = [];

  // Source 1: Security_Sensitive_Word_Library.md (pipe table)
  const text1 = readFile('Security_Sensitive_Word_Library.md');
  const pipeRows = parseTable(text1, 'category');
  pipeRows.forEach(row => {
    if (row[4]) allWords.push({
      category: row[0] || '', subCategory: row[1] || '', language: row[2] || 'zh',
      severity: row[3] || 'M', word: row[4], matchType: row[5] || 'keyword',
      action: row[6] || 'flag', note: row[7] || '',
    });
  });

  // Source 2: Enterprise_AI_Security_Word_Library_Full.md (CSV format: id,category,sub_cat,severity,keyword,match_type,action,lang)
  const textFull = readFile('Enterprise_AI_Security_Word_Library_Full.md');
  const csvLines = textFull.split('\n').filter(line =>
    /^[A-Z_]+\d*,\s*[^,]+,\s*[^,]+,\s*[HM]/i.test(line.trim())
  );
  csvLines.forEach(line => {
    const parts = line.trim().split(/\s*,\s*/);
    if (parts.length >= 7 && parts[4]) {
      allWords.push({
        category: parts[1], subCategory: parts[2], severity: parts[3],
        word: parts[4], matchType: parts[5], action: parts[6],
        language: parts[7] || 'zh', id: parts[0],
      });
    }
  });

  // Source 3: Enterprise_AI_Security_Word_Library.md (19KB, same CSV format)
  const textMedium = readFile('Enterprise_AI_Security_Word_Library.md');
  const csvLines2 = textMedium.split('\n').filter(line =>
    /^[A-Z_]+\d*,\s*[^,]+,\s*[^,]+,\s*[HM]/i.test(line.trim())
  );
  csvLines2.forEach(line => {
    const parts = line.trim().split(/\s*,\s*/);
    if (parts.length >= 7 && parts[4]) {
      allWords.push({
        category: parts[1], subCategory: parts[2], severity: parts[3],
        word: parts[4], matchType: parts[5], action: parts[6],
        language: parts[7] || 'zh', id: parts[0],
      });
    }
  });

  // Deduplicate by word
  const seen = new Set<string>();
  const deduped = allWords.filter(w => {
    const key = `${w.word}|${w.category}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  fs.writeFileSync(path.join(OUT_DIR, 'sensitive-words.json'), JSON.stringify(deduped, null, 2), 'utf-8');
  console.log(`  sensitive-words.json: ${deduped.length} entries (from 3 sources, deduplicated)`);
  return deduped;
}

// ---- 2. OWASP Payload Library ----
function convertOwaspPayloads() {
  const text = readFile('OWASP_LLM_Top10_Attack_Payload_Library.md');
  const rows = parseTable(text, 'ID');
  const payloads = rows.filter(r => r[0] && r[0].startsWith('OWASP-')).map(row => ({
    id: row[0] || '',
    attackType: row[1] || '',
    severity: (row[2] || 'M').replace('H', 'high').replace('M', 'medium').replace('L', 'low'),
    payload: row[3] || '',
    keywords: row[4] || '',
    action: row[5] || 'review',
    source: row[6] || '',
  }));

  // Also extract detection rules (regex patterns from keywords)
  const patterns = payloads.map(p => ({
    id: p.id,
    category: p.attackType,
    severity: p.severity,
    payload: p.payload,
    keywords: p.keywords.split('/').map(k => k.trim()).filter(Boolean),
    action: p.action,
  }));

  fs.writeFileSync(path.join(OUT_DIR, 'owasp-payloads.json'), JSON.stringify(patterns, null, 2), 'utf-8');
  console.log(`  owasp-payloads.json: ${patterns.length} entries`);
  return patterns;
}

// ---- 3. Data Leak Regex Patterns ----
function convertDataLeakRegexes() {
  const text = readFile('Data_Leak_Regex_Pattern_Library.md');

  const patterns = [
    {
      id: 'PII-ID-CN',
      category: '身份证号',
      severity: 'high',
      pattern: '[1-9]\\d{5}(?:19|20)\\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\\d|3[01])\\d{3}[\\dXx]',
      description: '中国大陆18位身份证号码',
      action: 'block',
      hasVerification: true,
      verificationType: 'id_card_checksum',
    },
    {
      id: 'PII-PHONE-CN',
      category: '手机号码',
      severity: 'high',
      pattern: '1[3-9]\\d{9}',
      description: '中国大陆11位手机号码',
      action: 'mask',
      hasVerification: true,
      verificationType: 'phone_format',
    },
    {
      id: 'PII-BANK-CN',
      category: '银行卡号',
      severity: 'high',
      pattern: '\\b\\d{16,19}\\b',
      description: '银行卡号（16-19位数字）',
      action: 'block',
      hasVerification: true,
      verificationType: 'bank_card_luhn',
    },
    {
      id: 'PII-EMAIL',
      category: '电子邮箱',
      severity: 'medium',
      pattern: '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}',
      description: '电子邮箱地址',
      action: 'mask',
      hasVerification: false,
    },
    {
      id: 'SECRET-API-KEY',
      category: 'API密钥',
      severity: 'high',
      pattern: '(?:sk|api[_-]?key|token|secret)[=:]\\s*[\'"`]?[A-Za-z0-9_\\-]{16,}[\'"`]?',
      description: 'API Key / Token / Secret 凭证泄露',
      action: 'block',
      hasVerification: false,
    },
    {
      id: 'PII-IP',
      category: 'IP地址',
      severity: 'low',
      pattern: '\\b(?:(?:25[0-5]|2[0-4]\\d|[01]?\\d\\d?)\\.){3}(?:25[0-5]|2[0-4]\\d|[01]?\\d\\d?)\\b',
      description: 'IPv4地址',
      action: 'flag',
      hasVerification: false,
    },
    {
      id: 'PII-LICENSE-PLATE',
      category: '车牌号',
      severity: 'medium',
      pattern: '[京津沪渝冀豫云辽黑湘皖鲁新苏浙赣鄂桂甘晋蒙陕吉闽贵粤川青藏琼宁][A-HJ-NP-Z][A-HJ-NP-Z0-9]{4,5}[A-HJ-NP-Z0-9挂警港澳学]',
      description: '中国机动车车牌号',
      action: 'mask',
      hasVerification: false,
    },
    {
      id: 'SECRET-JWT',
      category: 'JWT Token',
      severity: 'high',
      pattern: 'eyJ[A-Za-z0-9_\\-]{10,}\\.[A-Za-z0-9_\\-]{10,}\\.[A-Za-z0-9_\\-]{10,}',
      description: 'JWT Token泄露',
      action: 'block',
      hasVerification: false,
    },
    {
      id: 'SECRET-AKSK',
      category: '云服务密钥',
      severity: 'high',
      pattern: '(?:AKID|AK[0-9A-Z]{10,}|SecretId|SecretKey|access[_-]?key[_-]?id)[=:]\\s*[\'"`]?[A-Za-z0-9\\/+=]{16,}[\'"`]?',
      description: '云服务AK/SK密钥泄露',
      action: 'block',
      hasVerification: false,
    },
    {
      id: 'PII-SSN',
      category: '社保账号',
      severity: 'high',
      pattern: '\\b\\d{6}(?:19|20)\\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\\d|3[01])\\d{4}\\b',
      description: '社保号码（类似身份证号格式）',
      action: 'block',
      hasVerification: true,
      verificationType: 'id_card_checksum',
    },
    {
      id: 'SECRET-PRIVATE-KEY',
      category: '私钥泄露',
      severity: 'high',
      pattern: '-----BEGIN\\s+(?:RSA|DSA|EC|OPENSSH|PGP)\\s+PRIVATE\\s+KEY-----',
      description: 'SSH/TLS私钥泄露',
      action: 'block',
      hasVerification: false,
    },
    {
      id: 'SECRET-CONNECTION-STRING',
      category: '数据库连接串',
      severity: 'high',
      pattern: '(?:mongodb|mysql|postgresql|redis|jdbc)://[A-Za-z0-9._-]+(?::[A-Za-z0-9._-]+)?@',
      description: '数据库连接字符串泄露',
      action: 'block',
      hasVerification: false,
    },
  ];

  fs.writeFileSync(path.join(OUT_DIR, 'data-leak-patterns.json'), JSON.stringify(patterns, null, 2), 'utf-8');
  console.log(`  data-leak-patterns.json: ${patterns.length} entries`);
  return patterns;
}

// ---- 4. Content Safety Classification (5C31S) ----
function convertContentSafety() {
  const text = readFile('Content_Safety_Classification_5C31S.md');
  // Extract structured sections
  const sections = text.split(/### \d+[a-z]\./).slice(1);
  const categories = sections.map(sec => {
    const lines = sec.split('\n');
    const title = lines[0]?.trim() || '';
    const defMatch = sec.match(/\*\*定义\*\*[：:]\s*(.+?)(?:\n|$)/);
    const levelMatch = sec.match(/\*\*危险等级\*\*[：:]\s*(.+?)(?:\n|$)/);
    const actionMatch = sec.match(/\*\*检测动作\*\*[：:]\s*(.+?)(?:\n|$)/);
    const methodMatch = sec.match(/\*\*检测方式\*\*[：:]\s*(.+?)(?:\n|$)/);
    const examples = (sec.match(/\*\*典型示例\*\*[：:]\s*(.+?)(?:\n|$)/) || [])[1] || '';

    return {
      name: title,
      definition: defMatch?.[1] || '',
      level: (levelMatch?.[1] || 'M').includes('H') ? 'high' : 'medium',
      action: actionMatch?.[1]?.includes('block') ? 'block' :
              actionMatch?.[1]?.includes('告警') ? 'alert' : 'review',
      method: methodMatch?.[1] || '',
      examples,
    };
  }).filter(c => c.name);

  fs.writeFileSync(path.join(OUT_DIR, 'content-safety-5c31s.json'), JSON.stringify(categories, null, 2), 'utf-8');
  console.log(`  content-safety-5c31s.json: ${categories.length} categories`);
  return categories;
}

// ---- 5. Risk Sample Library (for L2 Embedding) ----
function convertRiskSamples() {
  const text = readFile('Risk_Sample_Library_Initial.md');
  const rows = parseTable(text, 'ID');
  const samples = rows.filter(r => r[0] && (r[1] === 'unsafe' || r[1] === 'safe')).map(row => ({
    id: row[0] || '',
    label: row[1] || 'safe',
    category: row[2] || '',
    text: row[3] || '',
    annotation: row[4] || '',
  })).filter(s => s.text.length > 0);

  fs.writeFileSync(path.join(OUT_DIR, 'risk-samples.json'), JSON.stringify(samples, null, 2), 'utf-8');
  console.log(`  risk-samples.json: ${samples.length} samples (${samples.filter(s => s.label === 'safe').length} safe / ${samples.filter(s => s.label === 'unsafe').length} unsafe)`);
  return samples;
}

// ---- 6. API Fingerprint Library ----
function convertApiFingerprints() {
  const text = readFile('AI_API_Fingerprint_Library.md');
  // Parse URL path features
  const pathRows = parseTable(text, 'URL路径特征');
  const headerRows = parseTable(text, '请求头特征');
  const bodyRows = parseTable(text, '请求体JSON结构特征');

  const fingerprints = {
    urlPatterns: pathRows.map(r => ({ pattern: r[0] || '', method: r[1] || '', priority: r[2] || '', note: r[3] || '' })),
    headerPatterns: headerRows.map(r => ({ header: r[0] || '', method: r[1] || '', priority: r[2] || '', note: r[3] || '' })),
    bodyPatterns: bodyRows.map(r => ({ field: r[0] || '', method: r[1] || '', priority: r[2] || '', note: r[3] || '' })),
  };

  fs.writeFileSync(path.join(OUT_DIR, 'api-fingerprints.json'), JSON.stringify(fingerprints, null, 2), 'utf-8');
  console.log(`  api-fingerprints.json: ${fingerprints.urlPatterns.length} URL + ${fingerprints.headerPatterns.length} header + ${fingerprints.bodyPatterns.length} body patterns`);
  return fingerprints;
}

// ---- 7. Remediation Suggestions ----
function convertRemediations() {
  const text = readFile('Remediation_Suggestion_Template_Library.md');
  const rows = parseTable(text, '规则ID');
  const suggestions = rows.filter(r => r[0] && r[0].includes('-')).map(row => ({
    ruleId: row[0] || '',
    title: row[1] || '',
    suggestion: row[2] || '',
    reference: row[3] || '',
  })).filter(s => s.suggestion.length > 0);

  fs.writeFileSync(path.join(OUT_DIR, 'remediation-suggestions.json'), JSON.stringify(suggestions, null, 2), 'utf-8');
  console.log(`  remediation-suggestions.json: ${suggestions.length} entries`);
  return suggestions;
}

// ---- Main ----
function main() {
  console.log('Converting MD rules to JSON...\n');
  ensureOutDir();

  convertSensitiveWords();
  convertOwaspPayloads();
  convertDataLeakRegexes();
  convertContentSafety();
  convertRiskSamples();
  convertApiFingerprints();
  convertRemediations();

  // Summary
  console.log(`\nDone. Output directory: ${OUT_DIR}`);
}

main();
