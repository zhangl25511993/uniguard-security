import crypto from 'crypto';
import { getDb, saveDb } from '../db';
import { encrypt, decrypt } from '../config';

// Big Keys

export async function getAllBigKeys() {
  const db = await getDb();
  const results = db.exec('SELECT id, model_name, provider_url, daily_quota, status, created_at FROM big_keys ORDER BY created_at DESC');
  if (!results[0]) return [];
  return results[0].values.map(row => ({
    id: row[0], model_name: row[1], provider_url: row[2], daily_quota: row[3], status: row[4], created_at: row[5]
  }));
}

export async function getBigKeyById(id: number) {
  const db = await getDb();
  const stmt = db.prepare('SELECT id, model_name, provider_url, daily_quota, status, created_at FROM big_keys WHERE id = ?');
  stmt.bind([id]);
  let row: any = null;
  if (stmt.step()) row = stmt.getAsObject();
  stmt.free();
  return row || undefined;
}

async function getBigKeyByIdInternal(id: number) {
  const db = await getDb();
  const stmt = db.prepare('SELECT * FROM big_keys WHERE id = ?');
  stmt.bind([id]);
  let row: any = null;
  if (stmt.step()) row = stmt.getAsObject();
  stmt.free();
  return row || undefined;
}

export async function getDecryptedApiKey(id: number): Promise<string> {
  const bigKey = await getBigKeyByIdInternal(id);
  if (!bigKey) throw new Error('Big key not found');
  return decrypt(bigKey.api_key_enc);
}

export async function createBigKey(modelName: string, providerUrl: string, apiKey: string, dailyQuota: number) {
  const db = await getDb();
  const apiKeyEnc = encrypt(apiKey);
  db.run('INSERT INTO big_keys (model_name, provider_url, api_key_enc, daily_quota) VALUES (?, ?, ?, ?)',
    [modelName, providerUrl, apiKeyEnc, dailyQuota]);
  saveDb();
  const results = db.exec('SELECT last_insert_rowid() as id');
  const newId = results[0]?.values[0]?.[0] as number;
  return getBigKeyById(newId);
}

export async function updateBigKey(id: number, updates: any) {
  const db = await getDb();
  const sets: string[] = [];
  const vals: any[] = [];
  if (updates.model_name !== undefined) { sets.push('model_name = ?'); vals.push(updates.model_name); }
  if (updates.provider_url !== undefined) { sets.push('provider_url = ?'); vals.push(updates.provider_url); }
  if (updates.api_key !== undefined) { sets.push('api_key_enc = ?'); vals.push(encrypt(updates.api_key)); }
  if (updates.daily_quota !== undefined) { sets.push('daily_quota = ?'); vals.push(updates.daily_quota); }
  if (updates.status !== undefined) { sets.push('status = ?'); vals.push(updates.status); }
  if (sets.length === 0) return;
  vals.push(id);
  db.run(`UPDATE big_keys SET ${sets.join(', ')} WHERE id = ?`, vals);
  saveDb();
}

export async function deleteBigKey(id: number) {
  const db = await getDb();
  db.run('DELETE FROM big_keys WHERE id = ?', [id]);
  saveDb();
}

// Small Keys

export function generateSmallKeyPrefix(): string {
  return 'sk-ug-' + crypto.randomBytes(4).toString('hex');
}

export async function distributeSmallKeys(bigKeyId: number, userIds: number[], dailyQuota: number, expireDays: number) {
  const db = await getDb();
  const expireDate = new Date(Date.now() + expireDays * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  const results: { keyPrefix: string; fullKey: string; userId: number }[] = [];

  db.run('BEGIN');
  try {
    for (const userId of userIds) {
      const fullKey = generateSmallKeyPrefix();
      db.run('INSERT INTO small_keys (key_prefix, big_key_id, user_id, daily_quota, expire_date) VALUES (?, ?, ?, ?, ?)',
        [fullKey, bigKeyId, userId, dailyQuota, expireDate]);
      results.push({ keyPrefix: fullKey.slice(0, 12) + '...', fullKey, userId });
    }
    db.run('COMMIT');
    saveDb();
  } catch (err) {
    db.run('ROLLBACK');
    throw err;
  }
  return results;
}

export async function getAllSmallKeys() {
  const db = await getDb();
  const results = db.exec(`
    SELECT sk.id, sk.key_prefix, sk.big_key_id, sk.user_id, sk.daily_quota, sk.expire_date, sk.status, sk.created_at,
           bk.model_name, u.name as employee_name, u.department
    FROM small_keys sk
    JOIN big_keys bk ON sk.big_key_id = bk.id
    JOIN users u ON sk.user_id = u.id
    ORDER BY sk.created_at DESC
  `);
  if (!results[0]) return [];
  return results[0].values.map(row => ({
    id: row[0], key_prefix: row[1], big_key_id: row[2], user_id: row[3], daily_quota: row[4],
    expire_date: row[5], status: row[6], created_at: row[7],
    model_name: row[8], employee_name: row[9], department: row[10]
  }));
}

export async function getSmallKeysByUserId(userId: number) {
  const db = await getDb();
  const stmt = db.prepare(`
    SELECT sk.id, sk.key_prefix, sk.big_key_id, sk.user_id, sk.daily_quota, sk.expire_date, sk.status, sk.created_at,
           bk.model_name, u.name as employee_name, u.department
    FROM small_keys sk
    JOIN big_keys bk ON sk.big_key_id = bk.id
    JOIN users u ON sk.user_id = u.id
    WHERE sk.user_id = ?
    ORDER BY sk.created_at DESC
  `);
  stmt.bind([userId]);
  const rows: any[] = [];
  while (stmt.step()) rows.push(stmt.getAsObject());
  stmt.free();
  return rows;
}

export async function getSmallKeyByPrefix(keyPrefix: string): Promise<any | undefined> {
  const db = await getDb();
  const stmt = db.prepare(`
    SELECT sk.*, bk.provider_url, bk.api_key_enc, bk.model_name
    FROM small_keys sk
    JOIN big_keys bk ON sk.big_key_id = bk.id
    WHERE sk.key_prefix = ?
  `);
  stmt.bind([keyPrefix]);
  let row: any = null;
  if (stmt.step()) row = stmt.getAsObject();
  stmt.free();
  return row || undefined;
}

export async function setSmallKeyStatus(id: number, status: string) {
  const db = await getDb();
  db.run('UPDATE small_keys SET status = ? WHERE id = ?', [status, id]);
  saveDb();
}

export async function deleteSmallKey(id: number) {
  const db = await getDb();
  db.run('DELETE FROM small_keys WHERE id = ?', [id]);
  saveDb();
}
