import { getDb, saveDb } from '../db';

export interface RiskAlert {
  id: string;
  level: 'high' | 'medium' | 'low';
  description: string;
  model_name: string;
  user_name: string;
  small_key_id: number | null;
  status: 'pending' | 'reviewing' | 'resolved' | 'ignored';
  detail: string;
  created_at: string;
  logs?: { time: string; action: string }[];
}

export interface RiskStats {
  high: number;
  medium: number;
  low: number;
  coverage: string;
}

let nextRiskId = 0;

async function getNextRiskId(): Promise<string> {
  if (nextRiskId === 0) {
    const db = await getDb();
    const result = db.exec("SELECT MAX(CAST(SUBSTR(id, 6) AS INTEGER)) FROM risk_alerts WHERE id LIKE 'RISK-%'");
    const maxId = result[0]?.values[0]?.[0] as number || 0;
    nextRiskId = maxId;
  }
  nextRiskId++;
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  return `RISK-${date}-${String(nextRiskId).padStart(4, '0')}`;
}

export async function getRiskStats(): Promise<RiskStats> {
  const db = await getDb();
  const high = db.exec("SELECT COUNT(*) FROM risk_alerts WHERE level = 'high' AND status NOT IN ('resolved', 'ignored')");
  const medium = db.exec("SELECT COUNT(*) FROM risk_alerts WHERE level = 'medium' AND status NOT IN ('resolved', 'ignored')");
  const low = db.exec("SELECT COUNT(*) FROM risk_alerts WHERE level = 'low' AND status NOT IN ('resolved', 'ignored')");
  const models = db.exec("SELECT COUNT(DISTINCT model_name) FROM risk_alerts");
  const users = db.exec("SELECT COUNT(DISTINCT user_name) FROM risk_alerts");

  return {
    high: (high[0]?.values[0]?.[0] as number) || 0,
    medium: (medium[0]?.values[0]?.[0] as number) || 0,
    low: (low[0]?.values[0]?.[0] as number) || 0,
    coverage: `${models[0]?.values[0]?.[0] || 0} 个模型 · ${users[0]?.values[0]?.[0] || 0} 个用户`,
  };
}

export async function getRiskAlerts(level?: string, status?: string): Promise<RiskAlert[]> {
  const db = await getDb();
  let sql = 'SELECT * FROM risk_alerts WHERE 1=1';
  const params: any[] = [];
  if (level && level !== 'all') {
    sql += ' AND level = ?';
    params.push(level);
  }
  if (status && status !== 'all') {
    sql += ' AND status = ?';
    params.push(status);
  }
  sql += ' ORDER BY created_at DESC LIMIT 100';

  const stmt = db.prepare(sql);
  if (params.length) stmt.bind(params);
  const rows: RiskAlert[] = [];
  while (stmt.step()) rows.push(stmt.getAsObject() as any);
  stmt.free();

  for (const row of rows) {
    const logStmt = db.prepare('SELECT action, created_at FROM risk_logs WHERE risk_id = ? ORDER BY created_at ASC');
    logStmt.bind([row.id]);
    row.logs = [];
    while (logStmt.step()) {
      const logRow = logStmt.getAsObject() as any;
      row.logs.push({ time: logRow.created_at.slice(11, 16), action: logRow.action });
    }
    logStmt.free();
  }

  return rows;
}

export async function getRiskById(id: string): Promise<RiskAlert | null> {
  const db = await getDb();
  const stmt = db.prepare('SELECT * FROM risk_alerts WHERE id = ?');
  stmt.bind([id]);
  let row: any = null;
  if (stmt.step()) row = stmt.getAsObject();
  stmt.free();
  if (!row) return null;

  const logStmt = db.prepare('SELECT action, created_at FROM risk_logs WHERE risk_id = ? ORDER BY created_at ASC');
  logStmt.bind([id]);
  row.logs = [];
  while (logStmt.step()) {
    const logRow = logStmt.getAsObject() as any;
    row.logs.push({ time: logRow.created_at.slice(11, 16), action: logRow.action });
  }
  logStmt.free();
  return row as RiskAlert;
}

export async function handleRiskAlert(
  riskId: string,
  action: 'freeze' | 'limit' | 'notify' | 'ignore',
  note: string,
  operator: string
): Promise<{ success: boolean; msg: string }> {
  const db = await getDb();
  const risk = await getRiskById(riskId);
  if (!risk) return { success: false, msg: '风险记录不存在' };

  const actionLabels: Record<string, string> = {
    freeze: '已冻结该 Key',
    limit: '已限制调用（白名单 IP，100次/小时）',
    notify: '已向用户发送确认通知',
    ignore: '已标记为误报',
  };

  const newStatus = action === 'ignore' ? 'ignored' : action === 'freeze' ? 'resolved' : 'reviewing';
  const actionDesc = `${actionLabels[action]}${note ? ' — ' + note : ''}`;

  db.run('BEGIN');
  try {
    db.run('UPDATE risk_alerts SET status = ? WHERE id = ?', [newStatus, riskId]);
    db.run('INSERT INTO risk_logs (risk_id, action) VALUES (?, ?)', [
      riskId,
      `管理员 ${operator} ${actionDesc}`,
    ]);

    if (action === 'freeze' && risk.small_key_id) {
      db.run('UPDATE small_keys SET status = ? WHERE id = ?', ['frozen', risk.small_key_id]);
    }

    db.run('COMMIT');
    saveDb();
    return { success: true, msg: `${actionLabels[action]} — ${riskId}` };
  } catch (err: any) {
    try { db.run('ROLLBACK'); } catch (_) {}
    return { success: false, msg: err.message || '处置失败' };
  }
}

// ====== Risk Detection Rules ======

export async function runRiskScan(): Promise<number> {
  const db = await getDb();
  let newAlerts = 0;

  // Rule 1: High frequency - detect users with >500 calls in the last hour
  newAlerts += await detectHighFrequency(db);

  // Rule 2: Usage spike - detect daily usage >3x average
  newAlerts += await detectUsageSpike(db);

  // Rule 3: Key about to expire
  newAlerts += await detectKeyExpiry(db);

  saveDb();
  return newAlerts;
}

async function addRiskAlert(
  db: any,
  level: 'high' | 'medium' | 'low',
  description: string,
  modelName: string,
  userName: string,
  detail: string,
  smallKeyId: number | null = null
): Promise<boolean> {
  // Deduplicate: skip if same description exists as pending/reviewing
  const existing = db.exec(
    "SELECT id FROM risk_alerts WHERE description = ? AND user_name = ? AND status IN ('pending', 'reviewing')",
  );
  if (existing[0]?.values.length > 0) return false;

  const id = await getNextRiskId();
  db.run(
    'INSERT INTO risk_alerts (id, level, description, model_name, user_name, small_key_id, status, detail) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [id, level, description, modelName, userName, smallKeyId, 'pending', detail]
  );
  db.run('INSERT INTO risk_logs (risk_id, action) VALUES (?, ?)', [id, '系统自动标记为' + (level === 'high' ? '高风险' : level === 'medium' ? '中风险' : '低风险')]);
  return true;
}

async function detectHighFrequency(db: any): Promise<number> {
  let count = 0;
  try {
    // Check users who made >500 calls in the last hour
    const result = db.exec(`
      SELECT ur.user_id, u.name, sk.key_prefix, sk.model_name, COUNT(*) as calls
      FROM usage_records ur
      JOIN users u ON ur.user_id = u.id
      JOIN small_keys sk ON ur.small_key_id = sk.id
      WHERE ur.timestamp > datetime('now', '-1 hour')
      GROUP BY ur.user_id
      HAVING calls > 500
    `);
    for (const row of result[0]?.values || []) {
      const [userId, userName, keyPrefix, modelName, calls] = row;
      const added = await addRiskAlert(
        db, 'high',
        `异常高频调用 — 1小时内请求超过${calls}次`,
        modelName as string, userName as string,
        `该用户的 API 调用频率在过去1小时内飙升至${calls}次，远超正常水平。疑似自动化脚本或异常使用。`,
        null
      );
      if (added) count++;
    }
  } catch (_) {}
  return count;
}

async function detectUsageSpike(db: any): Promise<number> {
  let count = 0;
  try {
    // Compare today's usage vs 7-day avg per user
    const result = db.exec(`
      SELECT ur.user_id, u.name, sk.model_name, sk.key_prefix,
             SUM(CASE WHEN ur.timestamp > datetime('now', '-1 day') THEN ur.prompt_tokens + ur.completion_tokens ELSE 0 END) as today_usage,
             (SUM(ur.prompt_tokens + ur.completion_tokens) - SUM(CASE WHEN ur.timestamp > datetime('now', '-1 day') THEN ur.prompt_tokens + ur.completion_tokens ELSE 0 END)) / 6.0 as avg_daily
      FROM usage_records ur
      JOIN users u ON ur.user_id = u.id
      JOIN small_keys sk ON ur.small_key_id = sk.id
      WHERE ur.timestamp > datetime('now', '-7 days')
      GROUP BY ur.user_id
      HAVING today_usage > avg_daily * 3 AND avg_daily > 0
    `);
    for (const row of result[0]?.values || []) {
      const [userId, userName, modelName, keyPrefix, todayUsage, avgDaily] = row;
      const ratio = Math.round((todayUsage as number) / (avgDaily as number));
      const added = await addRiskAlert(
        db, 'medium',
        `用量异常突增 — 单日用量超均值${ratio}倍`,
        modelName as string, userName as string,
        `用户${userName}今日 Token 消耗量远超日均消耗的${ratio}倍。需确认是否为正常的业务增长。`,
        null
      );
      if (added) count++;
    }
  } catch (_) {}
  return count;
}

async function detectKeyExpiry(db: any): Promise<number> {
  let count = 0;
  try {
    const result = db.exec(`
      SELECT sk.id, sk.key_prefix, sk.expire_date, sk.model_name, u.name
      FROM small_keys sk
      JOIN users u ON sk.user_id = u.id
      WHERE sk.status = 'active'
        AND sk.expire_date < datetime('now', '+3 days')
        AND sk.expire_date > datetime('now')
    `);
    for (const row of result[0]?.values || []) {
      const [keyId, keyPrefix, expireDate, modelName, userName] = row;
      const added = await addRiskAlert(
        db, 'low',
        `密钥即将过期 — ${expireDate}`,
        modelName as string, userName as string,
        `小 Key ${keyPrefix} 将在 ${expireDate} 到期，请及时续期或重新分配。`,
        keyId as number
      );
      if (added) count++;
    }
  } catch (_) {}
  return count;
}

export async function seedRiskData(): Promise<void> {
  const db = await getDb();
  const existing = db.exec("SELECT COUNT(*) FROM risk_alerts");
  if ((existing[0]?.values[0]?.[0] as number) > 0) return;

  const now = new Date();
  const fmt = (d: Date) => d.toISOString().replace('T', ' ').slice(0, 19);

  const alerts: Array<{ id: string; level: 'high' | 'medium' | 'low'; description: string; model_name: string; user_name: string; small_key_id: number | null; status: 'pending' | 'reviewing' | 'ignored'; detail: string; created_at: string; logs: string[] }> = [
    {
      id: 'RISK-20240602-0034', level: 'high',
      description: '疑似密钥泄露 — 短时间内从3个异常IP调用',
      model_name: 'DeepSeek', user_name: '赵强', small_key_id: null, status: 'pending',
      detail: '该用户的小 Key 在过去 30 分钟内从 3 个异常 IP 地址（地理位置分散：北京、新加坡、阿姆斯特丹）发起 API 调用，调用模式与正常使用行为偏离度 98%。存在密钥明文泄露或共享滥用风险。',
      created_at: fmt(new Date(now.getTime() - 3600000)),
      logs: ['系统自动标记为高风险，推送告警至管理员', '管理员 周文 将该 Key 临时冻结'],
    },
    {
      id: 'RISK-20240602-0028', level: 'high',
      description: '异常高频调用 — 1小时内请求超过1000次',
      model_name: 'Qwen', user_name: '李铭', small_key_id: null, status: 'pending',
      detail: '该用户的 API 调用频率在过去1小时内飙升至1024次，远超该用户日均调用频率（约50次/小时）。调用内容集中在批量文本生成，疑似自动化脚本。',
      created_at: fmt(new Date(now.getTime() - 7200000)),
      logs: ['系统自动标记为高风险'],
    },
    {
      id: 'RISK-20240602-0021', level: 'medium',
      description: '敏感词调用 — 含疑似越权提示词',
      model_name: 'MiniMax', user_name: '王芳', small_key_id: null, status: 'reviewing',
      detail: '检测到该用户发送的提示词中包含疑似越权获取系统信息的指令。经初步分析，可能属于无意的安全测试行为。',
      created_at: fmt(new Date(now.getTime() - 14400000)),
      logs: ['系统标记为中风险', '管理员 周文 开始审核'],
    },
    {
      id: 'RISK-20240602-0015', level: 'medium',
      description: '用量异常突增 — 单日用量超均值3倍',
      model_name: '文心一言', user_name: '陈雪', small_key_id: null, status: 'reviewing',
      detail: '用户陈雪今日 Token 消耗量达 195K，超过其日均消耗（约65K）的3倍。需确认是否为正常的项目冲刺使用。',
      created_at: fmt(new Date(now.getTime() - 21600000)),
      logs: ['系统标记为中风险'],
    },
    {
      id: 'RISK-20240602-0007', level: 'low',
      description: '新设备登录 — 首次从未知设备访问',
      model_name: 'DeepSeek', user_name: '刘洋', small_key_id: null, status: 'ignored',
      detail: '用户刘洋首次从一台新 Mac 设备发起 API 调用，设备指纹未在历史记录中出现。',
      created_at: fmt(new Date(now.getTime() - 28800000)),
      logs: ['系统标记为低风险', '管理员 周文 标记为已忽略（确认是新员工设备）'],
    },
  ];

  db.run('BEGIN');
  try {
    for (const a of alerts) {
      db.run(
        'INSERT INTO risk_alerts (id, level, description, model_name, user_name, small_key_id, status, detail, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [a.id, a.level, a.description, a.model_name, a.user_name, a.small_key_id, a.status, a.detail, a.created_at]
      );
      for (const log of a.logs) {
        const logTime = new Date(new Date(a.created_at).getTime() + 300000).toISOString().replace('T', ' ').slice(0, 19);
        db.run('INSERT INTO risk_logs (risk_id, action, created_at) VALUES (?, ?, ?)', [a.id, log, logTime]);
      }
    }
    db.run('COMMIT');
    saveDb();
  } catch (err) {
    try { db.run('ROLLBACK'); } catch (_) {}
    throw err;
  }
}
