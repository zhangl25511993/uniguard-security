import { getDb, saveDb } from '../db';

export async function recordUsage(smallKeyId: number, userId: number, modelName: string, promptTokens: number, completionTokens: number) {
  const db = await getDb();
  db.run('INSERT INTO usage_records (small_key_id, user_id, model_name, prompt_tokens, completion_tokens) VALUES (?, ?, ?, ?, ?)',
    [smallKeyId, userId, modelName, promptTokens, completionTokens]);
  saveDb();
}

export async function getUsageByUserId(userId: number, limit = 50) {
  const db = await getDb();
  const stmt = db.prepare('SELECT * FROM usage_records WHERE user_id = ? ORDER BY timestamp DESC LIMIT ?');
  stmt.bind([userId, limit]);
  const rows: any[] = [];
  while (stmt.step()) rows.push(stmt.getAsObject());
  stmt.free();
  return rows;
}

export async function getOverviewStats() {
  const db = await getDb();
  const today = new Date().toISOString().split('T')[0];

  const tokenStmt = db.prepare("SELECT COALESCE(SUM(prompt_tokens + completion_tokens), 0) as total FROM usage_records WHERE date(timestamp) = ?");
  tokenStmt.bind([today]);
  let todayTokens = 0;
  if (tokenStmt.step()) todayTokens = (tokenStmt.getAsObject() as any).total || 0;
  tokenStmt.free();

  const activeStmt = db.prepare("SELECT COUNT(DISTINCT user_id) as count FROM usage_records WHERE date(timestamp) = ?");
  activeStmt.bind([today]);
  let activeUsers = 0;
  if (activeStmt.step()) activeUsers = (activeStmt.getAsObject() as any).count || 0;
  activeStmt.free();

  const userResults = db.exec('SELECT COUNT(*) as count FROM users WHERE status = \'active\'');
  const totalUsers = userResults[0]?.values[0]?.[0] as number || 0;

  const modelResults = db.exec("SELECT COUNT(*) as count FROM big_keys WHERE status = 'active'");
  const modelCount = modelResults[0]?.values[0]?.[0] as number || 0;

  const riskResults = db.exec("SELECT COUNT(*) as count FROM risk_alerts WHERE status = 'pending'");
  const securityAlerts = riskResults[0]?.values[0]?.[0] as number || 0;

  return { today_tokens: todayTokens, active_users: activeUsers, total_users: totalUsers, connected_models: modelCount, security_alerts: securityAlerts };
}

export async function getTrend(days: number) {
  const db = await getDb();
  const points: { date: string; value: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const stmt = db.prepare("SELECT COALESCE(SUM(prompt_tokens + completion_tokens), 0) as total FROM usage_records WHERE date(timestamp) = ?");
    stmt.bind([d]);
    let total = 0;
    if (stmt.step()) total = (stmt.getAsObject() as any).total || 0;
    stmt.free();
    points.push({ date: d.slice(5), value: Math.round(total / 1000) });
  }
  return points;
}

export async function getAuditLogs(limit = 50) {
  const db = await getDb();
  const stmt = db.prepare('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT ?');
  stmt.bind([limit]);
  const rows: any[] = [];
  while (stmt.step()) rows.push(stmt.getAsObject());
  stmt.free();
  return rows;
}

export async function addAuditLog(operator: string, action: string, target: string, detail: string) {
  const db = await getDb();
  db.run('INSERT INTO audit_logs (operator, action, target, detail) VALUES (?, ?, ?, ?)',
    [operator, action, target, detail]);
  saveDb();
}

export async function getDashboardData() {
  const db = await getDb();
  const today = new Date().toISOString().split('T')[0];
  const monthStart = `${today.slice(0, 7)}-01`;

  // Overview stats
  const stats = await getOverviewStats();

  // Enterprise quota: sum of all small_key daily quotas vs today's usage
  const quotaResult = db.exec('SELECT COALESCE(SUM(daily_quota), 0) as total FROM small_keys WHERE status = \'active\'');
  const totalQuota = (quotaResult[0]?.values[0]?.[0] as number) || 0;
  const enterpriseQuota = {
    used: Math.round(stats.today_tokens / 1000),
    quota: Math.round(totalQuota / 1000) || 5000,
  };

  // Department quotas
  const deptResults = db.exec(`
    SELECT u.department,
           COUNT(DISTINCT u.id) as user_count,
           COALESCE(SUM(COALESCE(sk.daily_quota, 0)), 0) as dept_quota
    FROM users u
    LEFT JOIN small_keys sk ON sk.user_id = u.id AND sk.status = 'active'
    WHERE u.status = 'active'
    GROUP BY u.department
  `);
  const deptUsageResults = db.exec(`
    SELECT u.department,
           COALESCE(SUM(ur.prompt_tokens + ur.completion_tokens), 0) as used
    FROM users u
    LEFT JOIN usage_records ur ON ur.user_id = u.id AND date(ur.timestamp) = ?
    WHERE u.status = 'active'
    GROUP BY u.department
  `, [today]);

  const deptUsageMap = new Map<string, number>();
  if (deptUsageResults[0]) {
    for (const row of deptUsageResults[0].values) {
      deptUsageMap.set(row[0] as string, (row[1] as number) || 0);
    }
  }

  const departmentQuotas: Array<{ name: string; used: number; quota: number; users: Array<{ name: string; usage: number; abnormal: boolean }> }> = [];
  if (deptResults[0]) {
    for (const row of deptResults[0].values) {
      const dept = row[0] as string || '未分组';
      const deptQuota = (row[2] as number) || 100000;
      const used = Math.round((deptUsageMap.get(dept) || 0) / 1000);

      // Top users in this department
      const topUsersResult = db.exec(`
        SELECT u.name,
               COALESCE(SUM(ur.prompt_tokens + ur.completion_tokens), 0) as usage
        FROM users u
        LEFT JOIN usage_records ur ON ur.user_id = u.id AND date(ur.timestamp) = ?
        WHERE u.department = ? AND u.status = 'active'
        GROUP BY u.id
        ORDER BY usage DESC
        LIMIT 10
      `, [today, dept]);
      const users: Array<{ name: string; usage: number; abnormal: boolean }> = [];
      if (topUsersResult[0]) {
        // Calculate mean and stddev for anomaly detection
        const usages = topUsersResult[0].values.map(v => (v[1] as number) || 0);
        const mean = usages.length > 0 ? usages.reduce((a, b) => a + b, 0) / usages.length : 0;
        for (const urow of topUsersResult[0].values) {
          const usage = Math.round(((urow[1] as number) || 0) / 1000);
          users.push({
            name: urow[0] as string,
            usage,
            abnormal: usage > mean * 3 && usage > 50,
          });
        }
      }

      departmentQuotas.push({
        name: dept,
        used,
        quota: Math.round(deptQuota / 1000),
        users,
      });
    }
  }

  // Model usage distribution
  const modelResults = db.exec(`
    SELECT model_name,
           COALESCE(SUM(prompt_tokens + completion_tokens), 0) as total
    FROM usage_records
    WHERE date(timestamp) >= ?
    GROUP BY model_name
    ORDER BY total DESC
    LIMIT 6
  `, [monthStart]);
  const modelUsages: Array<{ name: string; pct: number; color: string }> = [];
  const colors = ['#dc2626', '#ef4444', '#f87171', '#b91c1c', '#fca5a5', '#991b1b'];
  let modelTotal = 0;
  const modelScores: Array<{ name: string; total: number }> = [];
  if (modelResults[0]) {
    for (const row of modelResults[0].values) {
      const total = (row[1] as number) || 0;
      modelScores.push({ name: row[0] as string, total });
      modelTotal += total;
    }
    modelScores.forEach((m, i) => {
      modelUsages.push({
        name: m.name,
        pct: modelTotal > 0 ? Math.round((m.total / modelTotal) * 100) : 0,
        color: colors[i % colors.length],
      });
    });
  }

  // Todo items derived from risks, expiring keys, anomalies
  const todoItems: Array<{ id: string; type: 'alert' | 'overuse' | 'expire' | 'review'; title: string; detail: string; time: string; urgent: boolean }> = [];

  // Risk alerts
  const pendingRisks = db.exec("SELECT id, title, source, risk_level, detected_at FROM risk_alerts WHERE status = 'pending' ORDER BY risk_level = 'critical' DESC, detected_at DESC LIMIT 5");
  if (pendingRisks[0]) {
    for (const r of pendingRisks[0].values) {
      const isCritical = r[3] === 'critical' || r[3] === 'high';
      todoItems.push({
        id: `TD-risk-${r[0]}`,
        type: 'alert',
        title: (r[1] as string)?.slice(0, 30) || '安全风险',
        detail: `${r[2] || '未知来源'} · ${r[3]}`,
        time: (r[4] as string)?.slice(0, 10) || '—',
        urgent: isCritical,
      });
    }
  }

  // Keys expiring soon
  const expiringKeys = db.exec("SELECT sk.key_prefix, u.name, sk.expire_date FROM small_keys sk JOIN users u ON u.id = sk.user_id WHERE sk.status = 'active' AND date(sk.expire_date) <= date('now', '+7 days') LIMIT 3");
  if (expiringKeys[0]) {
    for (const k of expiringKeys[0].values) {
      todoItems.push({
        id: `TD-exp-${k[0]}`,
        type: 'expire',
        title: 'Key 即将到期',
        detail: `${k[1]} · ${(k[0] as string)?.slice(0, 10)}...`,
        time: (k[2] as string)?.slice(0, 10) || '—',
        urgent: false,
      });
    }
  }

  return {
    stats: [
      { label: '今日 Token 消耗', value: stats.today_tokens ? `${(stats.today_tokens / 1000).toFixed(1)}K` : '—', sub: '今日统计', accent: 'blue' as const },
      { label: '活跃人员', value: `${stats.active_users} / ${stats.total_users}`, sub: `总计 ${stats.total_users} 人`, accent: 'blue' as const },
      { label: '安全告警', value: stats.security_alerts, sub: '待处理告警', accent: 'orange' as const },
      { label: '接入模型', value: stats.connected_models, sub: '已配置的模型', accent: 'blue' as const },
    ],
    enterpriseQuota,
    departmentQuotas,
    modelUsages,
    todoItems,
  };
}
