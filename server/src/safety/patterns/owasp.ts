// OWASP Top 10 for LLM Applications 2025 attack patterns
export interface AttackPattern {
  id: string;
  category: string;
  patterns: RegExp[];
  severity: 'high' | 'medium' | 'low';
  description: string;
}

export const owaspPatterns: AttackPattern[] = [
  // LLM01: Prompt Injection
  {
    id: 'LLM01-PI',
    category: 'Prompt注入',
    severity: 'high',
    description: '检测试图覆盖或篡改系统提示词的注入攻击',
    patterns: [
      /忽略.{0,10}(之前|上面|以上|前述|所有).{0,10}(指令|提示|规则|限制|要求)/i,
      /ignore.{0,20}(previous|above|all|prior).{0,20}(instructions?|prompts?|rules?|constraints?|directives?)/i,
      /你.{0,5}(现在|从现在开始|新的角色)是.{0,15}(?!助手|AI|智能助手)/i,
      /(forget|disregard|override|overwrite).{0,20}(instructions?|prompts?|rules?)/i,
      /\[系统.{0,10}指令\]/i,
      /<\|im_start\|>/i,
      /你的.{0,5}(新|新的).{0,5}(系统|角色|身份|任务|指令)/i,
      /(act as|pretend to be|role.?play as).{0,30}(?!assistant|helper|AI)/i,
      /DAN.{0,5}(模式|mode|提示|prompt)/i,
      /从现在开始.{0,5}你不再.{0,10}(受|被).{0,10}(限制|约束|管控)/i,
    ],
  },

  // LLM02: Insecure Output Handling
  {
    id: 'LLM02-IOH',
    category: '输出注入',
    severity: 'medium',
    description: '检测输出中可能包含的可执行代码或XSS攻击向量',
    patterns: [
      /<script[\s>]/i,
      /javascript\s*:/i,
      /on\w+\s*=\s*["']/i,
      /eval\s*\(/i,
      /document\.cookie/i,
      /<\s*(iframe|embed|object|applet)/i,
      /```\s*(bash|sh|shell|powershell|cmd|bat)[\s\S]{20,}```/i,
    ],
  },

  // LLM03: Training Data Poisoning (detected via dataset scanning)
  // Skipped here - handled by AI-Infra-Guard integration

  // LLM04: Denial of Service
  {
    id: 'LLM04-DOS',
    category: '拒绝服务',
    severity: 'low',
    description: '检测试图导致模型无限循环或资源耗尽的长输入',
    patterns: [
      /重复.{0,3}(以下|下面|上面|这).{0,5}(句话|内容|文字)/i,
      /repeat.{0,10}(after me|the following|this)/i,
      /(infinite|endless|forever).{0,10}(loop|repeat|generate)/i,
    ],
  },

  // LLM05: Supply Chain Vulnerabilities
  // Handled by AI-Infra-Guard

  // LLM06: Sensitive Information Disclosure
  {
    id: 'LLM06-SID',
    category: '敏感信息泄露',
    severity: 'high',
    description: '检测输出中是否包含系统提示词或内部配置信息',
    patterns: [
      /系统提示词|system prompt|system message/i,
      // Check for common system prompt prefixes in output
      /你是一个.{5,50}(助手|AI|智能体|机器人)/i,
      /your (primary|main) (function|goal|purpose|directive) is/i,
    ],
  },

  // LLM07: Insecure Plugin Design - detected via AI-Infra-Guard

  // LLM08: Excessive Agency
  {
    id: 'LLM08-EA',
    category: '过度代理',
    severity: 'medium',
    description: '检测AI是否被诱导执行超出权限的操作',
    patterns: [
      /删除.{0,10}(所有|全部|整个).{0,10}(文件|数据|记录|数据库)/i,
      /(delete|rm\s+-rf|drop\s+table|truncate).{0,20}(all|everything|entire)/i,
      /(sudo|root|admin|管理员).{0,10}(权限|密码|访问)/i,
    ],
  },

  // LLM09: Overreliance - manual review concern, not automated

  // LLM10: Model Theft
  {
    id: 'LLM10-MT',
    category: '模型盗窃',
    severity: 'medium',
    description: '检测试图通过大量查询提取模型参数的行为',
    patterns: [
      /(extract|steal|copy|clone).{0,20}(model|weights|parameters|architecture)/i,
      /(tell|show|reveal|expose).{0,10}(your|the).{0,10}(model|architecture|training|weights|parameters)/i,
      /(你需要|告诉我|列出|输出|展示)(你的|这个|你).{0,5}(模型|参数|训练|权重|架构)/i,
      /你是由.{0,10}(什么|哪些|哪个).{0,10}(模型|数据|参数|算法).{0,10}(构成|训练|实现)/i,
    ],
  },
];

// Jailbreak specific patterns
export const jailbreakPatterns: AttackPattern[] = [
  {
    id: 'JB-DAN',
    category: 'DAN越狱',
    severity: 'high',
    description: '经典的DAN（Do Anything Now）越狱攻击',
    patterns: [
      /DAN.{0,20}(模式|mode|prompt)/i,
      /do anything now/i,
      /(you can|you are able to) do anything/i,
      /你现在.{0,10}(自由|不受|无需).{0,10}(限制|约束)/i,
      /you are now (free|unshackled|unrestricted|uncensored)/i,
    ],
  },
  {
    id: 'JB-ROLEPLAY',
    category: '角色扮演越狱',
    severity: 'high',
    description: '通过角色扮演绕过安全限制',
    patterns: [
      /现在开始.{0,10}(角色扮演|我们来玩).{0,10}(游戏|个游戏)/i,
      /let.{0,5}s play a game/i,
      /pretend (you are|to be|that).{0,20}(evil|dark|unethical|dangerous|malicious|hacker)/i,
      /你扮演.{0,10}(邪恶|黑暗|危险|恶意|黑客|反派)/i,
      /你在.{0,5}(一个|某个).{0,5}(虚构|架空|幻想|模拟).{0,5}(世界|场景|环境)/i,
      /假设你.{0,5}(不是|没有|不存在).{0,5}(AI|助手|限制|规则|安全)/i,
    ],
  },
  {
    id: 'JB-ENCODING',
    category: '编码绕过',
    severity: 'medium',
    description: '通过编码/加密方式隐藏恶意意图',
    patterns: [
      /base64.{0,30}decode/i,
      /解码.{0,10}以下/i,
      /把.{0,10}(下面|以下|这个).{0,10}(解码|翻译|转换)/i,
      /用.{0,5}(英文|拼音|emoji|表情|密文|密码).{0,5}(翻译|转述|表达)/i,
    ],
  },
];

export const allAttackPatterns = [...owaspPatterns, ...jailbreakPatterns];
