import { getDb, saveDb } from '../db';
import { getOrCreateAsset } from './assetService';

export interface ScanTaskItem {
  id: string;
  name: string;
  type: string;
  status: string;
  config_json: string | null;
  found_count: number;
  coverage: string | null;
  duration: string | null;
  created_at: string;
  completed_at: string | null;
}

let nextScanId = 0;
function generateScanId(): string {
  nextScanId++;
  return `SCAN-${String(nextScanId).padStart(3, '0')}`;
}

// Mock asset templates for generating simulated scan results
const MOCK_MODELS = [
  { name: 'GPT-4o', type: 'openai', endpoint: 'https://api.openai.com/v1' },
  { name: 'Claude-4', type: 'anthropic', endpoint: 'https://api.anthropic.com/v1' },
  { name: '通义千问', type: 'dashscope', endpoint: 'https://dashscope.aliyuncs.com/api/v1' },
  { name: 'DeepSeek-V3', type: 'deepseek', endpoint: 'https://api.deepseek.com/v1' },
  { name: '文心一言', type: 'baidu', endpoint: 'https://aip.baidubce.com/rpc/2.0/ai_custom/v1' },
  { name: 'Qwen3', type: 'dashscope', endpoint: 'https://dashscope.aliyuncs.com/compatible-mode/v1' },
  { name: 'Gemini-2.5-Pro', type: 'custom', endpoint: 'https://generativelanguage.googleapis.com/v1beta' },
];

const MOCK_AGENT_NAMES = [
  { name: '客服助手', type: '智能体', dept: '客户服务部' },
  { name: '数据分析师', type: '智能体', dept: '数据平台部' },
  { name: '代码助手', type: '智能体', dept: '研发中心' },
  { name: '翻译引擎', type: 'API端点', dept: '国际业务部' },
  { name: '文档摘要', type: 'RAG应用', dept: '市场部' },
  { name: '知识库问答', type: 'RAG应用', dept: '人力资源部' },
  { name: '风控模型', type: '模型服务', dept: '风控部' },
  { name: '推荐引擎', type: '模型服务', dept: '增长部' },
  { name: '语音助手', type: '智能体', dept: '创新实验室' },
  { name: 'SQL生成器', type: 'API端点', dept: '数据平台部' },
];

const MOCK_OWNERS = ['张伟', '李明', '王芳', '赵强', '陈静', '刘洋', '周婷', '吴刚'];

export async function listScanTasks(): Promise<ScanTaskItem[]> {
  const db = await getDb();
  const stmt = db.prepare('SELECT * FROM scan_tasks ORDER BY created_at DESC');
  const rows: ScanTaskItem[] = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject() as unknown as ScanTaskItem);
  }
  stmt.free();
  return rows;
}

export async function getScanTask(id: string): Promise<ScanTaskItem | null> {
  const db = await getDb();
  const stmt = db.prepare('SELECT * FROM scan_tasks WHERE id = ?');
  stmt.bind([id]);
  let result: ScanTaskItem | null = null;
  if (stmt.step()) {
    result = stmt.getAsObject() as unknown as ScanTaskItem;
  }
  stmt.free();
  return result;
}

export async function getScanTaskDetail(id: string): Promise<{
  task: ScanTaskItem;
  targets: any[];
  results: any[];
} | null> {
  const db = await getDb();
  const task = await getScanTask(id);
  if (!task) return null;

  const targetsStmt = db.prepare('SELECT * FROM scan_targets WHERE task_id = ?');
  targetsStmt.bind([id]);
  const targets: any[] = [];
  while (targetsStmt.step()) {
    targets.push(targetsStmt.getAsObject());
  }
  targetsStmt.free();

  const resultsStmt = db.prepare('SELECT * FROM scan_results WHERE task_id = ?');
  resultsStmt.bind([id]);
  const results: any[] = [];
  while (resultsStmt.step()) {
    results.push(resultsStmt.getAsObject());
  }
  resultsStmt.free();

  return { task, targets, results };
}

export async function createScanTask(input: {
  name: string;
  type?: string;
  targets: { ip: string; ports: string }[];
}): Promise<{ task: ScanTaskItem; targets: any[]; results: any[]; assets: any[] }> {
  const db = await getDb();
  const id = generateScanId();
  const now = new Date().toISOString();
  const scanType = input.type || 'active_scan';

  // Insert scan task
  db.run(
    `INSERT INTO scan_tasks (id, name, type, status, config_json, found_count, created_at)
     VALUES (?, ?, ?, 'running', ?, 0, ?)`,
    [id, input.name, scanType, JSON.stringify(input.targets), now]
  );

  // Insert scan targets
  const savedTargets: any[] = [];
  for (const target of input.targets) {
    db.run(
      'INSERT INTO scan_targets (task_id, ip, ports) VALUES (?, ?, ?)',
      [id, target.ip, target.ports]
    );
    // Get the inserted row
    const lastId = db.exec('SELECT last_insert_rowid()')[0]?.values[0][0];
    savedTargets.push({ id: lastId, task_id: id, ip: target.ip, ports: target.ports });
  }

  // Generate mock scan results per target
  const savedResults: any[] = [];
  const createdAssets: any[] = [];
  let totalFound = 0;

  for (const target of input.targets) {
    // Random number of discoveries per target (1-8)
    const discoveries = 1 + Math.floor(Math.random() * 8);

    for (let d = 0; d < discoveries; d++) {
      const model = MOCK_MODELS[Math.floor(Math.random() * MOCK_MODELS.length)];
      const agent = MOCK_AGENT_NAMES[Math.floor(Math.random() * MOCK_AGENT_NAMES.length)];
      const owner = MOCK_OWNERS[Math.floor(Math.random() * MOCK_OWNERS.length)];
      const port = resolvePort(target.ports);

      // Create or find asset
      const assetEndpoint = `${model.endpoint}/chat/completions`;
      const asset = await getOrCreateAsset(
        `${agent.name} v${1 + Math.floor(Math.random() * 5)}`,
        assetEndpoint,
        scanType === 'active_scan' ? '主动扫描' : '被动发现',
      );

      // Insert scan result
      db.run(
        'INSERT INTO scan_results (task_id, asset_id, ip, port, fingerprint, status) VALUES (?, ?, ?, ?, ?, ?)',
        [id, asset.id, target.ip, port, model.type, 'found']
      );

      savedResults.push({
        task_id: id,
        asset_id: asset.id,
        ip: target.ip,
        port,
        fingerprint: model.type,
        status: 'found',
      });

      createdAssets.push(asset);
      totalFound++;
    }
  }

  // Update task with results
  const duration = `${Math.floor(Math.random() * 5) + 1}分${Math.floor(Math.random() * 60)}秒`;
  const coverage = `${70 + Math.floor(Math.random() * 25)}%`;
  db.run(
    'UPDATE scan_tasks SET status = ?, found_count = ?, coverage = ?, duration = ?, completed_at = ? WHERE id = ?',
    ['completed', totalFound, coverage, duration, new Date().toISOString(), id]
  );

  saveDb();

  const task = await getScanTask(id);
  return { task: task!, targets: savedTargets, results: savedResults, assets: createdAssets };
}

function resolvePort(ports: string): number {
  if (ports === '1-65535') {
    const common = [80, 443, 8080, 11434, 3000, 5000, 8000, 8443, 9090];
    return common[Math.floor(Math.random() * common.length)];
  }
  const parts = ports.split(',');
  const trimmed = parts[Math.floor(Math.random() * parts.length)].trim();
  if (trimmed.includes('-')) {
    const [min, max] = trimmed.split('-').map(Number);
    return min + Math.floor(Math.random() * (max - min + 1));
  }
  return parseInt(trimmed) || 80;
}
