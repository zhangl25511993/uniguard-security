import { getDb } from '../db';

export interface AssetItem {
  id: string;
  name: string;
  type: string;
  department: string | null;
  owner: string | null;
  model_type: string | null;
  model_name: string | null;
  provider_url: string | null;
  api_key_enc: string | null;
  endpoint: string | null;
  status: string;
  risk_level: string;
  assess_score: number;
  discover_method: string | null;
  last_seen: string | null;
  created_at: string;
  updated_at: string;
}

let nextId = 0;
function generateAssetId(): string {
  nextId++;
  return `AST-${String(nextId).padStart(3, '0')}`;
}

export async function listAssets(filters?: {
  search?: string;
  type?: string;
  status?: string;
  risk?: string;
}): Promise<AssetItem[]> {
  const db = await getDb();

  let sql = 'SELECT * FROM assets WHERE 1=1';
  const params: any[] = [];

  if (filters?.search) {
    sql += ' AND (name LIKE ? OR owner LIKE ? OR department LIKE ?)';
    const s = `%${filters.search}%`;
    params.push(s, s, s);
  }
  if (filters?.type) {
    sql += ' AND type = ?';
    params.push(filters.type);
  }
  if (filters?.status) {
    sql += ' AND status = ?';
    params.push(filters.status);
  }
  if (filters?.risk) {
    sql += ' AND risk_level = ?';
    params.push(filters.risk);
  }

  sql += ' ORDER BY updated_at DESC';

  const stmt = db.prepare(sql);
  stmt.bind(params);
  const rows: AssetItem[] = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject() as unknown as AssetItem);
  }
  stmt.free();
  return rows;
}

export async function getAsset(id: string): Promise<AssetItem | null> {
  const db = await getDb();
  const stmt = db.prepare('SELECT * FROM assets WHERE id = ?');
  stmt.bind([id]);
  let result: AssetItem | null = null;
  if (stmt.step()) {
    result = stmt.getAsObject() as unknown as AssetItem;
  }
  stmt.free();
  return result;
}

export async function createAsset(data: Partial<AssetItem>): Promise<AssetItem> {
  const db = await getDb();
  const id = generateAssetId();
  const now = new Date().toISOString();

  const asset: AssetItem = {
    id,
    name: data.name || '未命名资产',
    type: data.type || '智能体',
    department: data.department || null,
    owner: data.owner || null,
    model_type: data.model_type || null,
    model_name: data.model_name || null,
    provider_url: data.provider_url || null,
    api_key_enc: data.api_key_enc || null,
    endpoint: data.endpoint || null,
    status: data.status || 'online',
    risk_level: data.risk_level || 'low',
    assess_score: data.assess_score || 0,
    discover_method: data.discover_method || '手动补录',
    last_seen: data.last_seen || now,
    created_at: now,
    updated_at: now,
  };

  db.run(
    `INSERT INTO assets (id, name, type, department, owner, model_type, model_name, provider_url, api_key_enc, endpoint, status, risk_level, assess_score, discover_method, last_seen, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      asset.id, asset.name, asset.type, asset.department, asset.owner,
      asset.model_type, asset.model_name, asset.provider_url, asset.api_key_enc,
      asset.endpoint, asset.status, asset.risk_level, asset.assess_score,
      asset.discover_method, asset.last_seen, asset.created_at, asset.updated_at,
    ]
  );

  return asset;
}

export async function updateAsset(id: string, data: Partial<AssetItem>): Promise<boolean> {
  const db = await getDb();
  const existing = await getAsset(id);
  if (!existing) return false;

  const now = new Date().toISOString();
  const merged = { ...existing, ...data, id: existing.id, updated_at: now };

  db.run(
    `UPDATE assets SET name=?, type=?, department=?, owner=?, model_type=?, model_name=?,
     provider_url=?, api_key_enc=?, endpoint=?, status=?, risk_level=?, assess_score=?,
     discover_method=?, last_seen=?, updated_at=? WHERE id=?`,
    [
      merged.name, merged.type, merged.department, merged.owner,
      merged.model_type, merged.model_name, merged.provider_url, merged.api_key_enc,
      merged.endpoint, merged.status, merged.risk_level, merged.assess_score,
      merged.discover_method, merged.last_seen, merged.updated_at, id,
    ]
  );

  return true;
}

export async function deleteAsset(id: string): Promise<boolean> {
  const db = await getDb();
  const existing = await getAsset(id);
  if (!existing) return false;
  db.run('DELETE FROM assets WHERE id = ?', [id]);
  return true;
}

export async function getOrCreateAsset(
  name: string,
  endpoint: string,
  discoverMethod: string,
): Promise<AssetItem> {
  const db = await getDb();
  // Check if asset with matching endpoint exists
  const stmt = db.prepare('SELECT * FROM assets WHERE endpoint = ?');
  stmt.bind([endpoint]);
  let existing: AssetItem | null = null;
  if (stmt.step()) {
    existing = stmt.getAsObject() as unknown as AssetItem;
  }
  stmt.free();

  if (existing) {
    // Update last_seen
    db.run('UPDATE assets SET last_seen = ?, updated_at = ? WHERE id = ?', [
      new Date().toISOString(), new Date().toISOString(), existing.id,
    ]);
    return { ...existing, last_seen: new Date().toISOString(), updated_at: new Date().toISOString() };
  }

  return createAsset({
    name,
    endpoint,
    discover_method: discoverMethod,
    type: 'API端点',
    status: 'online',
  });
}
