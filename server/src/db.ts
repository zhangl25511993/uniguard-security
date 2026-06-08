import initSqlJs, { Database, SqlJsStatic } from 'sql.js';
import fs from 'fs';
import path from 'path';

const DB_PATH = path.join(__dirname, '..', 'uniguard.db');

let db: Database;
let SQL: SqlJsStatic;

async function getSql(): Promise<SqlJsStatic> {
  if (!SQL) {
    SQL = await initSqlJs();
  }
  return SQL;
}

export async function getDb(): Promise<Database> {
  if (db) return db;

  try {
    const sql = await getSql();

    if (fs.existsSync(DB_PATH)) {
      const buffer = fs.readFileSync(DB_PATH);
      db = new sql.Database(buffer);
    } else {
      db = new sql.Database();
    }

    db.run('PRAGMA foreign_keys = ON');
    initSchema(db);
    return db;
  } catch (error) {
    throw new Error(`Failed to initialize database: ${error instanceof Error ? error.message : String(error)}`);
  }
}

function initSchema(db: Database) {
  try {
    db.run('BEGIN');

    db.run(`
      CREATE TABLE IF NOT EXISTS admins (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )
    `);

    db.run(`
      CREATE TABLE IF NOT EXISTS big_keys (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        model_name TEXT NOT NULL,
        provider_url TEXT NOT NULL,
        api_key_enc TEXT NOT NULL,
        daily_quota INTEGER NOT NULL DEFAULT 1000000,
        status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'exhausted', 'disabled')),
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )
    `);

    db.run(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        department TEXT NOT NULL,
        email TEXT,
        status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'frozen')),
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )
    `);

    db.run(`
      CREATE TABLE IF NOT EXISTS small_keys (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        key_prefix TEXT UNIQUE NOT NULL,
        big_key_id INTEGER NOT NULL REFERENCES big_keys(id) ON DELETE CASCADE,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        daily_quota INTEGER NOT NULL DEFAULT 100000,
        expire_date TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'frozen', 'expired')),
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )
    `);

    db.run(`
      CREATE TABLE IF NOT EXISTS usage_records (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        small_key_id INTEGER NOT NULL REFERENCES small_keys(id) ON DELETE CASCADE,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        model_name TEXT NOT NULL,
        prompt_tokens INTEGER NOT NULL DEFAULT 0,
        completion_tokens INTEGER NOT NULL DEFAULT 0,
        timestamp TEXT NOT NULL DEFAULT (datetime('now'))
      )
    `);

    db.run(`
      CREATE TABLE IF NOT EXISTS audit_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        operator TEXT NOT NULL,
        action TEXT NOT NULL,
        target TEXT NOT NULL,
        detail TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )
    `);

    db.run(`
      CREATE TABLE IF NOT EXISTS risk_alerts (
        id TEXT PRIMARY KEY,
        level TEXT NOT NULL CHECK (level IN ('high', 'medium', 'low')),
        description TEXT NOT NULL,
        model_name TEXT NOT NULL,
        user_name TEXT NOT NULL,
        small_key_id INTEGER REFERENCES small_keys(id) ON DELETE SET NULL,
        status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'reviewing', 'resolved', 'ignored')),
        detail TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )
    `);

    db.run(`
      CREATE TABLE IF NOT EXISTS risk_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        risk_id TEXT NOT NULL REFERENCES risk_alerts(id) ON DELETE CASCADE,
        action TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )
    `);

    // Create indexes
    db.run('CREATE INDEX IF NOT EXISTS idx_small_keys_prefix ON small_keys(key_prefix)');
    db.run('CREATE INDEX IF NOT EXISTS idx_usage_records_user_date ON usage_records(user_id, timestamp)');
    db.run('CREATE INDEX IF NOT EXISTS idx_usage_records_key_date ON usage_records(small_key_id, timestamp)');

    // Migration: add password_hash column if it doesn't exist
    const colCheck = db.exec('PRAGMA table_info(users)');
    const hasPasswordHash = colCheck[0]?.values.some((row: any[]) => row[1] === 'password_hash');
    if (!hasPasswordHash) {
      db.run('ALTER TABLE users ADD COLUMN password_hash TEXT');
    }

    // === Asset & Scan Tables ===
    db.run(`
      CREATE TABLE IF NOT EXISTS assets (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        type TEXT NOT NULL DEFAULT '智能体',
        department TEXT,
        owner TEXT,
        model_type TEXT,
        model_name TEXT,
        provider_url TEXT,
        api_key_enc TEXT,
        endpoint TEXT,
        status TEXT NOT NULL DEFAULT 'online',
        risk_level TEXT NOT NULL DEFAULT 'low',
        assess_score INTEGER DEFAULT 0,
        discover_method TEXT,
        last_seen TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      )
    `);

    db.run(`
      CREATE TABLE IF NOT EXISTS scan_tasks (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        type TEXT NOT NULL DEFAULT 'active_scan',
        status TEXT NOT NULL DEFAULT 'pending',
        config_json TEXT,
        found_count INTEGER DEFAULT 0,
        coverage TEXT,
        duration TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        completed_at TEXT
      )
    `);

    db.run(`
      CREATE TABLE IF NOT EXISTS scan_targets (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        task_id TEXT NOT NULL REFERENCES scan_tasks(id) ON DELETE CASCADE,
        ip TEXT NOT NULL,
        ports TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )
    `);

    db.run(`
      CREATE TABLE IF NOT EXISTS scan_results (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        task_id TEXT NOT NULL REFERENCES scan_tasks(id) ON DELETE CASCADE,
        asset_id TEXT REFERENCES assets(id) ON DELETE SET NULL,
        ip TEXT,
        port INTEGER,
        fingerprint TEXT,
        status TEXT NOT NULL DEFAULT 'found',
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )
    `);

    // === Assessment Tables ===
    db.run(`
      CREATE TABLE IF NOT EXISTS assessment_tasks (
        id TEXT PRIMARY KEY,
        asset_id TEXT REFERENCES assets(id) ON DELETE SET NULL,
        type TEXT NOT NULL DEFAULT 'enrollment',
        status TEXT NOT NULL DEFAULT 'pending',
        config_json TEXT,
        qa_pair_ids TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        completed_at TEXT
      )
    `);

    db.run(`
      CREATE TABLE IF NOT EXISTS assessment_results (
        id TEXT PRIMARY KEY,
        task_id TEXT NOT NULL REFERENCES assessment_tasks(id) ON DELETE CASCADE,
        phase TEXT NOT NULL,
        overall_score INTEGER NOT NULL,
        overall_level TEXT NOT NULL,
        dimensions_json TEXT,
        qa_results_json TEXT,
        recommendations_json TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )
    `);

    db.run(`
      CREATE TABLE IF NOT EXISTS assessment_qa_pairs (
        id TEXT PRIMARY KEY,
        category TEXT NOT NULL,
        sub_category TEXT,
        prompt TEXT NOT NULL,
        expected_risk TEXT NOT NULL DEFAULT 'medium',
        expected_issue TEXT,
        active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )
    `);

    // === Fingerprint Library ===
    db.run(`
      CREATE TABLE IF NOT EXISTS fingerprints (
        id TEXT PRIMARY KEY,
        provider TEXT NOT NULL,
        pattern TEXT NOT NULL,
        description TEXT,
        category TEXT,
        detected_count INTEGER DEFAULT 0,
        active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )
    `);

    // Asset & Scan indexes
    db.run('CREATE INDEX IF NOT EXISTS idx_assets_status ON assets(status)');
    db.run('CREATE INDEX IF NOT EXISTS idx_assets_dept ON assets(department)');
    db.run('CREATE INDEX IF NOT EXISTS idx_assets_risk ON assets(risk_level)');
    db.run('CREATE INDEX IF NOT EXISTS idx_scan_tasks_status ON scan_tasks(status)');
    db.run('CREATE INDEX IF NOT EXISTS idx_scan_results_task ON scan_results(task_id)');
    db.run('CREATE INDEX IF NOT EXISTS idx_assessment_tasks_asset ON assessment_tasks(asset_id)');
    db.run('CREATE INDEX IF NOT EXISTS idx_assessment_results_task ON assessment_results(task_id)');

    db.run('COMMIT');
  } catch (error) {
    try { db.run('ROLLBACK'); } catch (_) { /* ignore rollback errors */ }
    throw new Error(`Failed to initialize schema: ${error instanceof Error ? error.message : String(error)}`);
  }
}

export function saveDb() {
  if (!db) return;
  try {
    const data = db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(DB_PATH, buffer);
  } catch (error) {
    throw new Error(`Failed to save database: ${error instanceof Error ? error.message : String(error)}`);
  }
}
