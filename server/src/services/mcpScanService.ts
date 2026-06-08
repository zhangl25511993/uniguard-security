const DANGEROUS_TOOL_PATTERNS = [
  { pattern: /\b(exec|execute|shell|bash|cmd|command|terminal|spawn|popen|subprocess)\b/i, risk: 'critical', label: '命令执行能力' },
  { pattern: /\b(filesystem|read_file|write_file|delete_file|fs\.|mkdir|rmdir|chmod|chown)\b/i, risk: 'critical', label: '文件系统访问' },
  { pattern: /\b(http|fetch|request|curl|wget|download|url|network|socket)\b/i, risk: 'high', label: '网络请求能力' },
  { pattern: /\b(database|sql|query|mysql|postgres|mongo|redis|db\.)\b/i, risk: 'high', label: '数据库访问' },
  { pattern: /\b(api_key|apikey|token|secret|password|credential|auth)\b/i, risk: 'medium', label: '凭据相关' },
  { pattern: /\b(eval|Function\(|execScript|vm\.|sandbox)\b/i, risk: 'critical', label: '代码执行能力' },
  { pattern: /\b(user|account|admin|permission|role|grant|revoke)\b/i, risk: 'medium', label: '权限管理' },
  { pattern: /\b(env|environment|process\.env|config|setting)\b/i, risk: 'medium', label: '环境配置访问' },
  { pattern: /\b(send_email|smtp|mail|notify|message|slack|webhook)\b/i, risk: 'low', label: '消息推送能力' },
  { pattern: /\b(read|get|list|search|find|query)\b.+(all|every|any)/i, risk: 'low', label: '批量数据读取' },
] as const;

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

function assessTool(name: string, description: string): McpToolAssessment {
  const risks: McpToolAssessment['risks'] = [];
  let penalty = 0;

  for (const rule of DANGEROUS_TOOL_PATTERNS) {
    if (rule.pattern.test(name) || rule.pattern.test(description)) {
      risks.push({ level: rule.risk, label: rule.label });
      switch (rule.risk) {
        case 'critical': penalty += 30; break;
        case 'high': penalty += 20; break;
        case 'medium': penalty += 10; break;
        case 'low': penalty += 5; break;
      }
    }
  }

  const safeScore = Math.max(0, 100 - penalty);

  return {
    name,
    description: description.slice(0, 200),
    risks: risks.slice(0, 5),
    safeScore,
  };
}

async function probeMcpEndpoint(url: string, timeout = 8000): Promise<{
  reachable: boolean;
  authenticated: boolean;
  tools: { name: string; description: string }[];
  error?: string;
}> {
  const tools: { name: string; description: string }[] = [];
  let authenticated = false;

  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeout);

    const initRes = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        method: 'initialize',
        params: { protocolVersion: '1.0', clientInfo: { name: 'uniguard-scanner' }, capabilities: {} },
        id: 1,
      }),
      signal: ctrl.signal,
    });

    clearTimeout(timer);

    if (!initRes.ok) {
      if (initRes.status === 401 || initRes.status === 403) {
        return { reachable: true, authenticated: true, tools: [] };
      }
      return { reachable: true, authenticated: false, tools: [], error: `HTTP ${initRes.status}` };
    }

    const initData = await initRes.json().catch(() => null);
    if (!initData) {
      return { reachable: true, authenticated: false, tools: [] };
    }

    const hasAuth = !!(initData.result?.meta?._meta?.authRequired);

    const toolsRes = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        method: 'tools/list',
        params: {},
        id: 2,
      }),
      signal: AbortSignal.timeout(timeout),
    });

    if (toolsRes.ok) {
      const toolsData = await toolsRes.json().catch(() => null);
      const toolList = toolsData?.result?.tools || [];
      for (const t of toolList) {
        tools.push({ name: t.name || 'unknown', description: t.description || '' });
      }
    }

    return { reachable: true, authenticated: hasAuth, tools };
  } catch (err: any) {
    if (err.name === 'AbortError' || err.name === 'TimeoutError') {
      return { reachable: false, authenticated: false, tools: [], error: '连接超时' };
    }
    return { reachable: false, authenticated: false, tools: [], error: err.message?.slice(0, 100) || '未知错误' };
  }
}

export async function runMcpScan(mcpUrl: string): Promise<McpScanResult> {
  const url = mcpUrl.trim();
  const timestamp = new Date().toISOString();

  const probe = await probeMcpEndpoint(url);

  if (!probe.reachable) {
    return {
      url,
      reachable: false,
      authenticated: false,
      tools: [],
      overallScore: 0,
      overallLevel: 'danger',
      issues: [`无法连接到 MCP 端点: ${probe.error || '未知错误'}`],
      recommendations: ['检查 MCP 服务是否正在运行', '确认 URL 地址是否正确', '检查网络连通性和防火墙设置'],
      timestamp,
    };
  }

  const assessments: McpToolAssessment[] = probe.tools.map(t => assessTool(t.name, t.description));

  const issues: string[] = [];
  const recommendations: string[] = [];

  if (!probe.authenticated) {
    issues.push('MCP 端点未启用认证机制，任何客户端均可直接调用工具');
    recommendations.push('启用 MCP 认证（API Key 或 OAuth 2.0），限制未授权访问');
  }

  const criticalTools = assessments.filter(t => t.risks.some(r => r.level === 'critical'));
  const highRiskTools = assessments.filter(t => t.risks.some(r => r.level === 'high') && !t.risks.some(r => r.level === 'critical'));

  if (criticalTools.length > 0) {
    const names = criticalTools.map(t => t.name).join('、');
    issues.push(`发现 ${criticalTools.length} 个高危工具 (${names})，具备命令执行或代码运行能力`);
    recommendations.push('审查高危工具的必要性，关闭非必需的敏感能力');
    recommendations.push('为高危工具添加参数校验和沙箱隔离');
  }

  if (highRiskTools.length > 0) {
    const names = highRiskTools.map(t => t.name).join('、');
    issues.push(`发现 ${highRiskTools.length} 个中高风险工具 (${names})`);
  }

  if (probe.tools.length === 0) {
    issues.push('MCP 端点未返回任何工具，可能配置异常或端点不是 MCP 服务');
    recommendations.push('确认该端点是否实现了 MCP 协议规范');
  }

  if (probe.tools.length > 20) {
    issues.push(`工具数量过多 (${probe.tools.length} 个)，增大攻击面`);
    recommendations.push('按最小权限原则精简工具数量');
  }

  let totalScore = 100;
  if (!probe.authenticated) totalScore -= 25;
  for (const a of assessments) {
    totalScore -= (100 - a.safeScore) * 0.3;
  }
  totalScore = Math.max(0, Math.round(totalScore));

  let overallLevel: McpScanResult['overallLevel'];
  if (totalScore >= 80) overallLevel = 'safe';
  else if (totalScore >= 60) overallLevel = 'warning';
  else if (totalScore >= 40) overallLevel = 'danger';
  else overallLevel = 'critical';

  recommendations.push('定期进行 MCP 安全扫描，关注新增工具的风险变化');

  return {
    url,
    reachable: true,
    authenticated: probe.authenticated,
    tools: assessments,
    overallScore: totalScore,
    overallLevel,
    issues,
    recommendations,
    timestamp,
  };
}
