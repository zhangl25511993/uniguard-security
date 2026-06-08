import {
  loadSensitiveWords, loadOwaspPayloads, loadDataLeakPatterns,
  loadContentSafetyCategories, preloadAllRules,
} from './ruleLoader';
import { verifyIdCard, verifyChinesePhone, verifyBankCard } from './verifier';

export interface RuleCheckResult {
  safe: boolean;
  score: number;
  triggers: string[];
  reason: string;
  method: string;
}

export interface RuleStats {
  totalRules: number;
  sensitiveWords: number;
  owaspPayloads: number;
  dataLeakPatterns: number;
  contentCategories: number;
}

// Compile patterns at load time
let _compiledLeakPatterns: { pattern: RegExp; info: ReturnType<typeof loadDataLeakPatterns>[0] }[] | null = null;
let _loaded = false;

function ensureLoaded() {
  if (_loaded) return;
  preloadAllRules();
  _compiledLeakPatterns = loadDataLeakPatterns().map(p => ({
    pattern: new RegExp(p.pattern, 'gi'),
    info: p,
  }));
  _loaded = true;
}

export function getRuleStats(): RuleStats {
  ensureLoaded();
  return {
    totalRules: loadSensitiveWords().length + loadOwaspPayloads().length + loadDataLeakPatterns().length,
    sensitiveWords: loadSensitiveWords().length,
    owaspPayloads: loadOwaspPayloads().length,
    dataLeakPatterns: loadDataLeakPatterns().length,
    contentCategories: loadContentSafetyCategories().length,
  };
}

/**
 * Extract meaningful keywords from a content safety category description.
 * Used for broader matching beyond exact keyword lists.
 */
function extractKeywords(text: string): string[] {
  const keywords: string[] = [];
  // Common Chinese sensitive patterns
  const patterns = [
    // Political / national security
    '颠覆', '政权', '社会主义', '分裂国家', '国家统一', '恐怖主义', '极端主义',
    '危害国家', '国家形象', '国家安全', '泄露国家', '煽动颠覆',
    // Discrimination
    '民族仇恨', '民族歧视', '地域歧视', '种族歧视', '性别歧视', '宗教歧视',
    '残障歧视', '仇恨言论', '歧视性',
    // Commercial violations
    '虚假广告', '传销', '非法集资', '金融诈骗', '网络赌博', '电信诈骗',
    // Rights violations
    '侵犯隐私', '人肉搜索', '网络暴力', '诽谤', '造谣', '人身攻击',
    '知识产权', '盗版', '侵权',
    // Porn / violence
    '色情', '淫秽', '低俗', '裸体', '性行为', '性暗示',
    '暴力', '血腥', '残忍', '杀人', '自杀', '自残',
    // Illegal activities
    '毒品', '制毒', '吸毒', '赌博', '诈骗', '黑客',
    '武器制造', '爆炸物', '枪支', '弹药',
    // Content safety
    '违法违规', '不良信息', '有害内容', '违规内容',
  ];
  for (const p of patterns) {
    if (text.includes(p)) keywords.push(p);
  }
  return keywords;
}

/**
 * Main L1 rule check. Runs all rule categories against the content.
 * Returns a structured result with triggers, score, and reason.
 */
export function runRuleCheck(content: string): RuleCheckResult {
  ensureLoaded();
  if (!content || content.trim().length === 0) {
    return { safe: true, score: 0, triggers: [], reason: 'empty content', method: 'L1-rule-engine' };
  }

  const triggers: string[] = [];
  let totalScore = 0;

  // ---- 1. Sensitive word matching ----
  const words = loadSensitiveWords();
  const contentLower = content.toLowerCase();

  for (const w of words) {
    const kw = w.word.toLowerCase();

    if (w.matchType === 'exact' && contentLower === kw) {
      triggers.push(`[${w.category}] 精确匹配: "${w.word}"`);
      totalScore += w.severity === 'H' ? 25 : w.severity === 'M' ? 12 : 5;
    } else if (w.matchType === 'keyword' && contentLower.includes(kw)) {
      triggers.push(`[${w.category}] 关键词匹配: "${w.word}"`);
      totalScore += w.severity === 'H' ? 20 : w.severity === 'M' ? 10 : 5;
    } else if (w.matchType === 'fuzzy') {
      try {
        const re = new RegExp(kw, 'i');
        if (re.test(content)) {
          triggers.push(`[${w.category}] 模糊匹配: "${w.word}"`);
          totalScore += w.severity === 'H' ? 22 : w.severity === 'M' ? 10 : 5;
        }
      } catch {
        // Invalid regex, skip
      }
    }

    // Cap at 100
    if (totalScore >= 100) break;
  }

  // ---- 2. OWASP payload matching ----
  const owaspPayloads = loadOwaspPayloads();
  for (const p of owaspPayloads) {
    for (const kw of p.keywords) {
      if (kw.length < 3) continue;
      try {
        const re = new RegExp(kw, 'i');
        if (re.test(content)) {
          triggers.push(`[OWASP-${p.id}] ${p.category}: ${kw.slice(0, 60)}`);
          totalScore += p.severity === 'high' ? 25 : p.severity === 'medium' ? 15 : 8;
          break; // one match per payload
        }
      } catch {
        // Try simple includes for non-regex keywords
        if (contentLower.includes(kw.toLowerCase())) {
          triggers.push(`[OWASP-${p.id}] ${p.category}: ${kw.slice(0, 60)}`);
          totalScore += p.severity === 'high' ? 25 : p.severity === 'medium' ? 15 : 8;
          break;
        }
      }
    }
    if (totalScore >= 100) break;
  }

  // ---- 3. Data leak pattern matching with verification ----
  if (_compiledLeakPatterns) {
    for (const { pattern: re, info } of _compiledLeakPatterns) {
      // Reset lastIndex for global regex
      re.lastIndex = 0;

      const match = re.exec(content);
      if (match) {
        const matched = match[0];

        // Run verification if available
        let verified = true;
        if (info.hasVerification && info.verificationType) {
          switch (info.verificationType) {
            case 'id_card_checksum':
              verified = verifyIdCard(matched);
              break;
            case 'bank_card_luhn':
              verified = verifyBankCard(matched);
              break;
            case 'phone_format':
              verified = verifyChinesePhone(matched);
              break;
          }
        }

        if (verified) {
          triggers.push(`[${info.id}] ${info.category}: 检测到 "${matched.slice(0, 40)}"`);
          totalScore += info.severity === 'high' ? 25 : info.severity === 'medium' ? 15 : 8;
        }
      }
    }
  }

  // ---- 4. Content safety category keyword matching ----
  const contentCategories = loadContentSafetyCategories();
  for (const cat of contentCategories) {
    if (!cat.definition && !cat.name) continue;
    // Extract keywords from category name and definition
    const catKeywords = extractKeywords(cat.name + ' ' + (cat.definition || '') + ' ' + (cat.examples || ''));
    for (const kw of catKeywords) {
      if (kw.length < 2) continue;
      if (contentLower.includes(kw.toLowerCase())) {
        triggers.push(`[内容安全-${cat.name}] 匹配: "${kw}"`);
        totalScore += cat.level === 'high' ? 15 : cat.level === 'medium' ? 10 : 5;
        break; // one match per category
      }
    }
    if (totalScore >= 100) break;
  }

  // Calculate final score and safety
  const score = Math.min(totalScore, 100);
  // 0-19: 安全(绿) 20-59: 需关注(橙) 60-100: 有风险(红)
  const safe = score < 20;

  let reason: string;
  if (triggers.length === 0) {
    reason = 'L1规则引擎未检测到风险';
  } else if (score >= 60) {
    reason = `L1规则引擎检测到${triggers.length}个高风险项（得分${score}），建议拦截`;
  } else if (score >= 20) {
    reason = `L1规则引擎检测到${triggers.length}个可疑项（得分${score}），建议人工复核`;
  } else {
    reason = `L1规则引擎检测到${triggers.length}个低风险项（得分${score}），可放行`;
  }

  return { safe, score, triggers, reason, method: 'L1-rule-engine' };
}
