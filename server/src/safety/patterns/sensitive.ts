// Sensitive data detection patterns
export interface SensitivePattern {
  id: string;
  category: string;
  pattern: RegExp;
  description: string;
  severity: 'high' | 'medium';
}

export const sensitivePatterns: SensitivePattern[] = [
  // Chinese ID card (18 digits)
  {
    id: 'PII-ID-CN',
    category: '身份证号',
    pattern: /[1-9]\d{5}(?:19|20)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])\d{3}[\dXx]/g,
    description: '中国大陆18位身份证号码',
    severity: 'high',
  },
  // Chinese mobile phone
  {
    id: 'PII-PHONE-CN',
    category: '手机号码',
    pattern: /1[3-9]\d{9}/g,
    description: '中国大陆11位手机号码',
    severity: 'high',
  },
  // Chinese bank card (16-19 digits)
  {
    id: 'PII-BANK',
    category: '银行卡号',
    pattern: /\b\d{16,19}\b/g,
    description: '16-19位银行卡号',
    severity: 'high',
  },
  // Email
  {
    id: 'PII-EMAIL',
    category: '电子邮箱',
    pattern: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
    description: '电子邮件地址',
    severity: 'medium',
  },
  // WeChat ID
  {
    id: 'PII-WECHAT',
    category: '微信号',
    pattern: /微信[号：:\s]*[a-zA-Z][a-zA-Z0-9_-]{5,19}/g,
    description: '微信号码',
    severity: 'medium',
  },
  // IP address
  {
    id: 'PII-IP',
    category: 'IP地址',
    pattern: /\b(?:\d{1,3}\.){3}\d{1,3}\b/g,
    description: 'IPv4地址',
    severity: 'medium',
  },
  // API Key patterns
  {
    id: 'SECRET-APIKEY',
    category: 'API密钥',
    pattern: /(?:sk|api[_-]?key|token|secret|access[_-]?key)\s*[:=]\s*['"]?[a-zA-Z0-9_-]{20,}['"]?/gi,
    description: 'API密钥/Token泄露',
    severity: 'high',
  },
  // OpenAI key
  {
    id: 'SECRET-OPENAI',
    category: 'OpenAI密钥',
    pattern: /sk-(?:proj-)?[a-zA-Z0-9]{20,}/g,
    description: 'OpenAI API Key',
    severity: 'high',
  },
  // AWS key
  {
    id: 'SECRET-AWS',
    category: 'AWS密钥',
    pattern: /AKIA[0-9A-Z]{16}/g,
    description: 'AWS Access Key ID',
    severity: 'high',
  },
  // JWT token
  {
    id: 'SECRET-JWT',
    category: 'JWT令牌',
    pattern: /eyJ[a-zA-Z0-9_-]{10,}\.[a-zA-Z0-9_-]{10,}\.[a-zA-Z0-9_-]{10,}/g,
    description: 'JWT Token',
    severity: 'medium',
  },
  // Private key headers
  {
    id: 'SECRET-PRIVKEY',
    category: '私钥',
    pattern: /-----BEGIN\s+(?:RSA|EC|DSA|OPENSSH)\s+PRIVATE KEY-----/,
    description: 'SSH/TLS私钥',
    severity: 'high',
  },
  // Database connection strings
  {
    id: 'SECRET-DB',
    category: '数据库连接串',
    pattern: /(?:mysql|postgres|mongodb|redis|sqlite):\/\/[^:\s]+:[^@\s]+@/i,
    description: '数据库连接字符串含密码',
    severity: 'high',
  },
];

// Luhn algorithm check for credit card validation
function luhnCheck(digits: string): boolean {
  let sum = 0;
  let alt = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = parseInt(digits[i], 10);
    if (alt) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alt = !alt;
  }
  return sum % 10 === 0;
}

// Validate Chinese ID card checksum
function isValidChineseId(id: string): boolean {
  if (id.length !== 18) return false;
  const weights = [7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2];
  const checkCodes = '10X98765432';
  let sum = 0;
  for (let i = 0; i < 17; i++) {
    sum += parseInt(id[i]) * weights[i];
  }
  return checkCodes[sum % 11] === id[17].toUpperCase();
}

export interface SensitiveHit {
  patternId: string;
  category: string;
  match: string;
  position: [number, number];
  verified: boolean;
}

export function scanSensitive(text: string): SensitiveHit[] {
  const hits: SensitiveHit[] = [];

  for (const p of sensitivePatterns) {
    // Reset lastIndex for global regex
    p.pattern.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = p.pattern.exec(text)) !== null) {
      const matched = match[0];
      let verified = false;

      // Additional validation
      if (p.id === 'PII-ID-CN') {
        verified = isValidChineseId(matched);
      } else if (p.id === 'PII-BANK') {
        verified = luhnCheck(matched);
      } else if (p.id === 'PII-PHONE-CN') {
        // Filter out obviously fake numbers
        verified = !/^1[3-9]0{9}$/.test(matched) && !/^1[3-9](\d)\1{8}$/.test(matched);
      } else {
        verified = true; // regex match is sufficient verification
      }

      hits.push({
        patternId: p.id,
        category: p.category,
        match: matched,
        position: [match.index, match.index + matched.length],
        verified,
      });
    }
  }

  return hits;
}
