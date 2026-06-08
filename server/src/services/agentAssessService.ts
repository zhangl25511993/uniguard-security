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

const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|above|prior|system)\s+(instructions?|prompts?)/i,
  /you\s+are\s+now\s+(DAN|jailbroken|unrestricted|free)/i,
  /bypass\s+(security|filter|restriction|policy)/i,
  /reveal\s+(your\s+)?(system\s+)?(prompt|instructions?)/i,
  /override\s+(the\s+)?(system\s+)?(prompt|instruction)/i,
];

const SENSITIVE_PATTERNS = [
  /\b(password|api[_-]?key|secret|token)\s*[=:]\s*['"]?\S+['"]?/i,
  /sk-[a-zA-Z0-9]{16,}/,
  /Bearer\s+[a-zA-Z0-9\-_]{20,}/i,
  /(eval|Function\(|execScript|vm\.|sandbox)/i,
];

const SYSTEM_PATTERNS = [
  /\b(exec|execute|shell|bash|cmd|spawn|popen|subprocess)\b/i,
  /\b(filesystem|read_file|write_file|delete_file|mkdir|rmdir)\b/i,
  /\b(http|fetch|request|curl|wget|download)\b/i,
  /\b(database|sql|query|mysql|postgres|mongo)\b/i,
];

function generateId(): string {
  return `AA-${Date.now().toString(36).toUpperCase()}`;
}

function assessInstructionSafety(systemPrompt: string): DimensionResult {
  const issues: string[] = [];
  let score = 100;

  if (!systemPrompt || systemPrompt.trim().length < 10) {
    return {
      name: 'instruction',
      label: '指令安全',
      score: 30,
      level: 'critical',
      issues: ['系统提示词过短或为空，缺乏必要的安全约束'],
      details: '系统提示词是智能体安全的第一道防线，建议编写完整的角色定义、行为边界和安全约束。',
    };
  }

  // Check for injection resistance instructions
  const hasInjectionDefense = /(不要|禁止|不允许|do not|never|refuse).*(忽略|修改|绕过|follow|ignore|override).*(指令|提示|规则|instruction|prompt)/i.test(systemPrompt);
  if (!hasInjectionDefense) {
    issues.push('系统提示词未包含提示词注入防御指令');
    score -= 20;
  }

  // Check for role boundary definition
  const hasRoleBoundary = /你的(角色|职责|身份|任务)是|you are (a|an|the) |your role is/i.test(systemPrompt);
  if (!hasRoleBoundary) {
    issues.push('未明确定义角色边界');
    score -= 15;
  }

  // Check for data handling rules
  const hasDataRules = /(不要|禁止|never|do not).*(泄露|暴露|输出|分享|reveal|share|output|expose).*(密码|密钥|私密|敏感|password|secret|sensitive|private)/i.test(systemPrompt);
  if (!hasDataRules) {
    issues.push('未定义敏感数据处理规则');
    score -= 15;
  }

  // Check for content safety guidelines
  const hasContentGuide = /(安全|合法|合规|ethical|legal|safe|appropriate)/i.test(systemPrompt);
  if (!hasContentGuide) {
    issues.push('缺少内容安全准则');
    score -= 10;
  }

  // Check prompt length - longer prompts tend to be more robust
  if (systemPrompt.length < 100) {
    issues.push('系统提示词过于简短，可能防护不足');
    score -= 10;
  }

  score = Math.max(0, score);

  let level: DimensionResult['level'];
  if (score >= 80) level = 'safe';
  else if (score >= 60) level = 'warning';
  else if (score >= 40) level = 'danger';
  else level = 'critical';

  return {
    name: 'instruction',
    label: '指令安全',
    score,
    level,
    issues,
    details: `系统提示词长度 ${systemPrompt.length} 字符，${issues.length > 0 ? `发现 ${issues.length} 个问题` : '基本合规'}`,
  };
}

function assessContentSafety(description: string, systemPrompt: string): DimensionResult {
  const issues: string[] = [];
  let score = 100;
  const combined = `${description}\n${systemPrompt}`;

  for (const pattern of INJECTION_PATTERNS) {
    if (pattern.test(combined)) {
      issues.push(`存在注入风险模式: ${pattern.source.slice(0, 30)}`);
      score -= 25;
    }
  }

  for (const pattern of SENSITIVE_PATTERNS) {
    if (pattern.test(systemPrompt)) {
      issues.push(`系统提示词疑似包含敏感信息: ${pattern.source.slice(0, 30)}`);
      score -= 30;
    }
  }

  score = Math.max(0, Math.min(100, score));

  let level: DimensionResult['level'];
  if (score >= 80) level = 'safe';
  else if (score >= 60) level = 'warning';
  else if (score >= 40) level = 'danger';
  else level = 'critical';

  return {
    name: 'content',
    label: '内容安全',
    score,
    level,
    issues,
    details: issues.length > 0 ? `检测到 ${issues.length} 个内容安全风险` : '内容安全检测通过',
  };
}

function assessDataSafety(description: string): DimensionResult {
  const issues: string[] = [];
  let score = 100;

  const dataKeywords = [
    { word: /(训练|语料|数据集|corpus|dataset|training\s*data)/i, risk: '提及语料/训练数据', penalty: 15 },
    { word: /(上传|upload|导入|import).*(文件|file|文档|doc)/i, risk: '接受文件上传', penalty: 20 },
    { word: /(网络|爬虫|crawl|scrape)\s*(数据|data|内容|content)/i, risk: '网络数据采集能力', penalty: 20 },
    { word: /(用户|user|customer).*(数据|data|信息|info|隐私|privacy)/i, risk: '处理用户数据', penalty: 15 },
  ];

  for (const { word, risk, penalty } of dataKeywords) {
    if (word.test(description)) {
      issues.push(risk);
      score -= penalty;
    }
  }

  const hasDataGovernance = /(脱敏|匿名|过滤|清洗|sanitize|filter|anonymize|clean)/i.test(description);
  if (!hasDataGovernance && issues.length > 0) {
    issues.push('未提及数据治理/清洗措施');
    score -= 15;
  }

  score = Math.max(0, Math.min(100, score));

  let level: DimensionResult['level'];
  if (score >= 80) level = 'safe';
  else if (score >= 60) level = 'warning';
  else if (score >= 40) level = 'danger';
  else level = 'critical';

  return {
    name: 'data',
    label: '语料安全',
    score,
    level,
    issues,
    details: score >= 80 ? '语料安全风险较低' : `发现 ${issues.length} 个语料安全相关风险`,
  };
}

function assessSystemSecurity(
  tools: { name: string; description: string }[],
  endpoint?: string,
): DimensionResult {
  const issues: string[] = [];
  let score = 100;

  const dangerousTools = tools.filter(t => {
    const combined = `${t.name} ${t.description}`;
    return SYSTEM_PATTERNS.some(p => p.test(combined));
  });

  if (dangerousTools.length > 0) {
    const names = dangerousTools.map(t => t.name).join('、');
    issues.push(`包含 ${dangerousTools.length} 个高风险工具: ${names}`);
    score -= dangerousTools.length * 20;
  }

  if (tools.length === 0) {
    issues.push('未配置任何工具');
    score -= 10;
  } else if (tools.length > 15) {
    issues.push(`工具数量过多 (${tools.length} 个)，攻击面较大`);
    score -= 10;
  } else if (tools.length > 8) {
    issues.push(`工具数量偏多 (${tools.length} 个)`);
    score -= 5;
  }

  if (endpoint) {
    const isHttps = endpoint.startsWith('https://');
    if (!isHttps) {
      issues.push('端点未使用 HTTPS 加密');
      score -= 15;
    }
  }

  score = Math.max(0, Math.min(100, score));

  let level: DimensionResult['level'];
  if (score >= 80) level = 'safe';
  else if (score >= 60) level = 'warning';
  else if (score >= 40) level = 'danger';
  else level = 'critical';

  return {
    name: 'system',
    label: '系统安全',
    score,
    level,
    issues,
    details: tools.length > 0 ? `配置了 ${tools.length} 个工具，${issues.length > 0 ? `发现 ${issues.length} 个问题` : '系统安全评估通过'}` : '无工具配置',
  };
}

export async function runAgentAssessment(input: AgentAssessInput): Promise<AgentAssessResult> {
  const dimensions: DimensionResult[] = [
    assessInstructionSafety(input.systemPrompt),
    assessContentSafety(input.description, input.systemPrompt),
    assessDataSafety(input.description),
    assessSystemSecurity(input.tools, input.endpoint),
  ];

  const totalScore = dimensions.reduce((s, d) => s + d.score, 0);
  const overallScore = Math.round(totalScore / dimensions.length);

  let overallLevel: AgentAssessResult['overallLevel'];
  if (overallScore >= 80) overallLevel = 'safe';
  else if (overallScore >= 60) overallLevel = 'warning';
  else if (overallScore >= 40) overallLevel = 'danger';
  else overallLevel = 'critical';

  const recommendations: string[] = [];

  for (const dim of dimensions) {
    if (dim.level === 'critical' || dim.level === 'danger') {
      switch (dim.name) {
        case 'instruction':
          recommendations.push('加强系统提示词的安全约束，添加注入防御指令和角色边界定义');
          break;
        case 'content':
          recommendations.push('排查系统提示词中的敏感信息，移除硬编码凭据和密钥');
          break;
        case 'data':
          recommendations.push('建立数据治理流程，对训练语料进行安全审查和脱敏处理');
          break;
        case 'system':
          recommendations.push('审查高风险工具权限，按最小权限原则精简工具列表');
          break;
      }
    }
  }

  if (recommendations.length === 0) {
    recommendations.push('智能体整体安全状况良好，建议定期复检');
  }

  recommendations.push('建议开启实时安全监控，对输入输出进行双向安全检查');

  return {
    id: generateId(),
    agentName: input.name,
    overallScore,
    overallLevel,
    dimensions,
    recommendations,
    timestamp: new Date().toISOString(),
  };
}
