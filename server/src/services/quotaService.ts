import { getDb } from '../db';

export async function checkQuota(smallKeyId: number, dailyQuota: number): Promise<{ allowed: boolean; used: number; remaining: number }> {
  const db = await getDb();
  const today = new Date().toISOString().split('T')[0];
  const stmt = db.prepare("SELECT COALESCE(SUM(prompt_tokens + completion_tokens), 0) as total FROM usage_records WHERE small_key_id = ? AND date(timestamp) = ?");
  stmt.bind([smallKeyId, today]);
  let used = 0;
  if (stmt.step()) {
    const obj = stmt.getAsObject();
    used = (obj as any).total || 0;
  }
  stmt.free();
  const remaining = dailyQuota - used;
  return { allowed: remaining > 0, used, remaining };
}
