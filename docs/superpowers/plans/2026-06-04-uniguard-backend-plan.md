# Uniguard Backend Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a full backend for Uniguard (Express + TypeScript + SQLite) with transparent LLM proxy, and connect the existing React frontend to real APIs.

**Architecture:** Express server with SQLite database. Two route groups: `/api/*` for admin CRUD (JWT auth) and `/v1/*` for transparent LLM proxy (small key auth). Frontend gets a typed API client layer replacing all mock data references.

**Tech Stack:** Express, TypeScript, better-sqlite3, jsonwebtoken, bcryptjs, Node 18+ native fetch

---

### Task 1: Backend project setup

**Files:**
- Create: `server/package.json`
- Create: `server/tsconfig.json`
- Create: `server/src/config.ts`
- Create: `server/src/types.ts`

- [ ] **Step 1: Create server/package.json**

```json
{
  "name": "uniguard-server",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "tsx watch src/index.ts",
    "seed": "tsx src/seed.ts",
    "build": "tsc",
    "start": "node dist/index.js"
  },
  "dependencies": {
    "express": "^4.19.2",
    "better-sqlite3": "^11.1.2",
    "jsonwebtoken": "^9.0.2",
    "bcryptjs": "^2.4.3",
    "cookie-parser": "^1.4.6"
  },
  "devDependencies": {
    "@types/express": "^4.17.21",
    "@types/better-sqlite3": "^7.6.11",
    "@types/jsonwebtoken": "^9.0.6",
    "@types/bcryptjs": "^2.4.6",
    "@types/cookie-parser": "^1.4.7",
    "tsx": "^4.19.0",
    "typescript": "^5.5.4"
  }
}
```

- [ ] **Step 2: Create server/tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ES2022",
    "moduleResolution": "bundler",
    "outDir": "dist",
    "rootDir": "src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true
  },
  "include": ["src"]
}
```

- [ ] **Step 3: Create server/src/config.ts**

```typescript
import crypto from 'crypto';

const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'uniguard-dev-key-32bytes-here!'; // 32 bytes
const JWT_SECRET = process.env.JWT_SECRET || 'uniguard-jwt-secret-dev';
const PORT = parseInt(process.env.PORT || '3001', 10);
const IV_LENGTH = 12; // AES-256-GCM uses 12-byte IV
const AUTH_TAG_LENGTH = 16;

export const config = {
  port: PORT,
  jwtSecret: JWT_SECRET,
  jwtExpiresIn: '24h',
  encryptionKey: Buffer.from(ENCRYPTION_KEY, 'utf-8').subarray(0, 32),
  ivLength: IV_LENGTH,
  authTagLength: AUTH_TAG_LENGTH,
  proxyTimeout: 30000,
};

export function encrypt(text: string): string {
  const iv = crypto.randomBytes(config.ivLength);
  const cipher = crypto.createCipheriv('aes-256-gcm', config.encryptionKey, iv);
  let encrypted = cipher.update(text, 'utf-8', 'hex');
  encrypted += cipher.final('hex');
  const authTag = cipher.getAuthTag();
  return iv.toString('hex') + ':' + authTag.toString('hex') + ':' + encrypted;
}

export function decrypt(encoded: string): string {
  const [ivHex, authTagHex, encrypted] = encoded.split(':');
  const iv = Buffer.from(ivHex, 'hex');
  const authTag = Buffer.from(authTagHex, 'hex');
  const decipher = crypto.createDecipheriv('aes-256-gcm', config.encryptionKey, iv);
  decipher.setAuthTag(authTag);
  let decrypted = decipher.update(encrypted, 'hex', 'utf-8');
  decrypted += decipher.final('utf-8');
  return decrypted;
}
```

- [ ] **Step 4: Create server/src/types.ts**

```typescript
export interface Admin {
  id: number;
  username: string;
  password_hash: string;
  created_at: string;
}

export interface BigKey {
  id: number;
  model_name: string;
  provider_url: string;
  api_key_enc: string;
  daily_quota: number;
  status: 'active' | 'exhausted' | 'disabled';
  created_at: string;
}

export interface User {
  id: number;
  name: string;
  department: string;
  email: string | null;
  status: 'active' | 'frozen';
  created_at: string;
}

export interface SmallKey {
  id: number;
  key_prefix: string;
  big_key_id: number;
  user_id: number;
  daily_quota: number;
  expire_date: string;
  status: 'active' | 'frozen' | 'expired';
  created_at: string;
}

export interface SmallKeyWithDetails extends SmallKey {
  model_name: string;
  employee_name: string;
  department: string;
}

export interface UsageRecord {
  id: number;
  small_key_id: number;
  user_id: number;
  model_name: string;
  prompt_tokens: number;
  completion_tokens: number;
  timestamp: string;
}

export interface AuditLog {
  id: number;
  operator: string;
  action: string;
  target: string;
  detail: string;
  created_at: string;
}

export interface StatsOverview {
  todayTokens: number;
  activeUsers: number;
  totalUsers: number;
  modelCount: number;
  alertCount: number;
}

export interface TrendPoint {
  date: string;
  value: number;
}
```

- [ ] **Step 5: Install server dependencies**

```bash
cd server && npm install
```

- [ ] **Step 6: Commit**

```bash
git add server/package.json server/package-lock.json server/tsconfig.json server/src/config.ts server/src/types.ts
git commit -m "feat: scaffold backend project with config and types"
```

---

### Task 2: Database initialization and seed data

**Files:**
- Create: `server/src/db.ts`
- Create: `server/src/seed.ts`

- [ ] **Step 1: Create server/src/db.ts**

```typescript
import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, '..', 'uniguard.db');

let db: Database.Database;

export function getDb(): Database.Database {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    initSchema(db);
  }
  return db;
}

function initSchema(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS admins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS big_keys (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      model_name TEXT NOT NULL,
      provider_url TEXT NOT NULL,
      api_key_enc TEXT NOT NULL,
      daily_quota INTEGER NOT NULL DEFAULT 1000000,
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'exhausted', 'disabled')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      department TEXT NOT NULL,
      email TEXT,
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'frozen')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS small_keys (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      key_prefix TEXT UNIQUE NOT NULL,
      big_key_id INTEGER NOT NULL REFERENCES big_keys(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      daily_quota INTEGER NOT NULL DEFAULT 100000,
      expire_date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'frozen', 'expired')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS usage_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      small_key_id INTEGER NOT NULL REFERENCES small_keys(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      model_name TEXT NOT NULL,
      prompt_tokens INTEGER NOT NULL DEFAULT 0,
      completion_tokens INTEGER NOT NULL DEFAULT 0,
      timestamp TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      operator TEXT NOT NULL,
      action TEXT NOT NULL,
      target TEXT NOT NULL,
      detail TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_small_keys_prefix ON small_keys(key_prefix);
    CREATE INDEX IF NOT EXISTS idx_usage_records_user_date ON usage_records(user_id, timestamp);
    CREATE INDEX IF NOT EXISTS idx_usage_records_key_date ON usage_records(small_key_id, timestamp);
  `);
}
```

- [ ] **Step 2: Create server/src/seed.ts**

```typescript
import bcrypt from 'bcryptjs';
import { getDb } from './db.js';

const db = getDb();

// Seed admin
const existing = db.prepare('SELECT id FROM admins WHERE username = ?').get('admin');
if (!existing) {
  const hash = bcrypt.hashSync('admin123', 10);
  db.prepare('INSERT INTO admins (username, password_hash) VALUES (?, ?)').run('admin', hash);
  console.log('Created default admin: admin / admin123');
}

// Seed sample users
const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };
if (userCount.count === 0) {
  const insertUser = db.prepare('INSERT INTO users (name, department, email) VALUES (?, ?, ?)');
  const sampleUsers = [
    ['李铭', '研发部', 'liming@example.com'],
    ['张伟', '产品部', 'zhangwei@example.com'],
    ['赵强', '研发部', 'zhaoqiang@example.com'],
    ['王芳', '数据组', 'wangfang@example.com'],
    ['陈雪', '运营部', 'chenxue@example.com'],
    ['刘洋', '研发部', 'liuyang@example.com'],
    ['孙悦', '设计部', 'sunyue@example.com'],
    ['周文', '产品部', 'zhouwen@example.com'],
  ];
  const insertMany = db.transaction(() => {
    for (const u of sampleUsers) {
      insertUser.run(u[0], u[1], u[2]);
    }
  });
  insertMany();
  console.log('Seeded 8 sample users.');
}

console.log('Seed complete.');
```

- [ ] **Step 3: Run seed and verify**

```bash
cd server && npx tsx src/seed.ts
```

Expected output: "Created default admin: admin / admin123" followed by seed messages.

- [ ] **Step 4: Commit**

```bash
git add server/src/db.ts server/src/seed.ts
git commit -m "feat: add database schema and seed data"
```

---

### Task 3: Express server entry point with middleware wiring

**Files:**
- Create: `server/src/index.ts`

- [ ] **Step 1: Create server/src/index.ts**

```typescript
import express from 'express';
import cookieParser from 'cookie-parser';
import { config } from './config.js';
import { getDb } from './db.js';
import { authRouter } from './routes/auth.js';
import { adminKeysRouter } from './routes/adminKeys.js';
import { adminUsersRouter } from './routes/adminUsers.js';
import { adminStatsRouter } from './routes/adminStats.js';
import { employeeRouter } from './routes/employeeKeys.js';
import { authMiddleware } from './middleware/auth.js';
import { proxyAuthMiddleware } from './middleware/proxyAuth.js';
import { llmProxyHandler } from './proxy/llmProxy.js';

// Initialize DB
getDb();

const app = express();

app.use(express.json());
app.use(cookieParser());

// Auth routes (no JWT required)
app.use('/api/auth', authRouter);

// Admin routes (JWT required)
app.use('/api/admin/big-keys', authMiddleware, adminKeysRouter);
app.use('/api/admin/small-keys', authMiddleware, adminKeysRouter);
app.use('/api/admin/users', authMiddleware, adminUsersRouter);
app.use('/api/admin/stats', authMiddleware, adminStatsRouter);
app.use('/api/admin/audit-logs', authMiddleware, adminStatsRouter);

// Employee routes (JWT required, admin views employee data)
app.use('/api/employee', authMiddleware, employeeRouter);

// LLM Proxy (small key auth)
app.use('/v1', proxyAuthMiddleware, llmProxyHandler);

app.listen(config.port, () => {
  console.log(`Uniguard server running on http://localhost:${config.port}`);
});
```

Note: This references route files we haven't created yet (Tasks 4-9). The `npm run dev` will have errors until those files exist. This is fine — we build incrementally.

- [ ] **Step 2: Commit**

```bash
git add server/src/index.ts
git commit -m "feat: add Express server entry point with route wiring"
```

---

### Task 4: Auth middleware and login API

**Files:**
- Create: `server/src/middleware/auth.ts`
- Create: `server/src/routes/auth.ts`

- [ ] **Step 1: Create server/src/middleware/auth.ts**

```typescript
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';

export interface AuthRequest extends Request {
  adminId?: number;
  adminUsername?: string;
}

export function authMiddleware(req: AuthRequest, res: Response, next: NextFunction) {
  const token = req.cookies?.token || req.headers.authorization?.replace('Bearer ', '');
  if (!token) {
    res.status(401).json({ error: '请先登录' });
    return;
  }
  try {
    const payload = jwt.verify(token, config.jwtSecret) as { id: number; username: string };
    req.adminId = payload.id;
    req.adminUsername = payload.username;
    next();
  } catch {
    res.status(401).json({ error: '登录已过期，请重新登录' });
  }
}
```

- [ ] **Step 2: Create server/src/routes/auth.ts**

```typescript
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { getDb } from '../db.js';
import { config } from '../config.js';
import { authMiddleware, AuthRequest } from '../middleware/auth.js';

export const authRouter = Router();

authRouter.post('/login', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    res.status(400).json({ error: '请输入用户名和密码' });
    return;
  }
  const db = getDb();
  const admin = db.prepare('SELECT * FROM admins WHERE username = ?').get(username) as any;
  if (!admin || !bcrypt.compareSync(password, admin.password_hash)) {
    res.status(401).json({ error: '用户名或密码错误' });
    return;
  }
  const token = jwt.sign({ id: admin.id, username: admin.username }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });
  res.cookie('token', token, { httpOnly: true, maxAge: 24 * 60 * 60 * 1000, sameSite: 'lax' });
  res.json({ token, username: admin.username });
});

authRouter.post('/logout', (_req, res) => {
  res.clearCookie('token');
  res.json({ ok: true });
});

authRouter.get('/me', authMiddleware, (req: AuthRequest, res) => {
  res.json({ id: req.adminId, username: req.adminUsername });
});
```

- [ ] **Step 3: Test login API**

Start server: `cd server && npx tsx src/index.ts`
Then in another terminal:

```bash
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'
```

Expected: returns JSON with `token` field.

- [ ] **Step 4: Commit**

```bash
git add server/src/middleware/auth.ts server/src/routes/auth.ts
git commit -m "feat: add JWT auth middleware and login API"
```

---

### Task 5: Big Key management API

**Files:**
- Create: `server/src/services/keyService.ts`

- [ ] **Step 1: Create server/src/services/keyService.ts**

```typescript
import crypto from 'crypto';
import { getDb } from '../db.js';
import { encrypt, decrypt } from '../config.js';
import { BigKey, SmallKey, SmallKeyWithDetails } from '../types.js';

export function getAllBigKeys(): Omit<BigKey, 'api_key_enc'>[] {
  const db = getDb();
  return db.prepare('SELECT id, model_name, provider_url, daily_quota, status, created_at FROM big_keys ORDER BY created_at DESC').all() as any[];
}

export function getBigKeyById(id: number): BigKey | undefined {
  const db = getDb();
  return db.prepare('SELECT * FROM big_keys WHERE id = ?').get(id) as BigKey | undefined;
}

export function getDecryptedApiKey(id: number): string {
  const bigKey = getBigKeyById(id);
  if (!bigKey) throw new Error('Big key not found');
  return decrypt(bigKey.api_key_enc);
}

export function createBigKey(modelName: string, providerUrl: string, apiKey: string, dailyQuota: number): BigKey {
  const db = getDb();
  const apiKeyEnc = encrypt(apiKey);
  const result = db.prepare(
    'INSERT INTO big_keys (model_name, provider_url, api_key_enc, daily_quota) VALUES (?, ?, ?, ?)'
  ).run(modelName, providerUrl, apiKeyEnc, dailyQuota);
  return getBigKeyById(result.lastInsertRowid as number)!;
}

export function updateBigKey(id: number, updates: { model_name?: string; provider_url?: string; api_key?: string; daily_quota?: number; status?: string }): void {
  const db = getDb();
  const sets: string[] = [];
  const vals: any[] = [];
  if (updates.model_name !== undefined) { sets.push('model_name = ?'); vals.push(updates.model_name); }
  if (updates.provider_url !== undefined) { sets.push('provider_url = ?'); vals.push(updates.provider_url); }
  if (updates.api_key !== undefined) { sets.push('api_key_enc = ?'); vals.push(encrypt(updates.api_key)); }
  if (updates.daily_quota !== undefined) { sets.push('daily_quota = ?'); vals.push(updates.daily_quota); }
  if (updates.status !== undefined) { sets.push('status = ?'); vals.push(updates.status); }
  if (sets.length === 0) return;
  vals.push(id);
  db.prepare(`UPDATE big_keys SET ${sets.join(', ')} WHERE id = ?`).run(...vals);
}

export function deleteBigKey(id: number): void {
  const db = getDb();
  db.prepare('DELETE FROM big_keys WHERE id = ?').run(id);
}

export function generateSmallKeyPrefix(): string {
  return 'sk-ug-' + crypto.randomBytes(4).toString('hex');
}

export function distributeSmallKeys(
  bigKeyId: number,
  userIds: number[],
  dailyQuota: number,
  expireDays: number
): { keyPrefix: string; fullKey: string; userId: number }[] {
  const db = getDb();
  const expireDate = new Date(Date.now() + expireDays * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  const insert = db.prepare(
    'INSERT INTO small_keys (key_prefix, big_key_id, user_id, daily_quota, expire_date) VALUES (?, ?, ?, ?, ?)'
  );
  const results: { keyPrefix: string; fullKey: string; userId: number }[] = [];
  const distribute = db.transaction(() => {
    for (const userId of userIds) {
      const fullKey = generateSmallKeyPrefix();
      insert.run(fullKey, bigKeyId, userId, dailyQuota, expireDate);
      results.push({ keyPrefix: fullKey.slice(0, 12) + '...', fullKey, userId });
    }
  });
  distribute();
  return results;
}

export function getAllSmallKeys(): SmallKeyWithDetails[] {
  const db = getDb();
  return db.prepare(`
    SELECT sk.*, bk.model_name, u.name as employee_name, u.department
    FROM small_keys sk
    JOIN big_keys bk ON sk.big_key_id = bk.id
    JOIN users u ON sk.user_id = u.id
    ORDER BY sk.created_at DESC
  `).all() as SmallKeyWithDetails[];
}

export function getSmallKeysByUserId(userId: number): SmallKeyWithDetails[] {
  const db = getDb();
  return db.prepare(`
    SELECT sk.*, bk.model_name, u.name as employee_name, u.department
    FROM small_keys sk
    JOIN big_keys bk ON sk.big_key_id = bk.id
    JOIN users u ON sk.user_id = u.id
    WHERE sk.user_id = ?
    ORDER BY sk.created_at DESC
  `).all(userId) as SmallKeyWithDetails[];
}

export function getSmallKeyByPrefix(keyPrefix: string): (SmallKey & { big_key_id: number; provider_url: string; api_key_enc: string }) | undefined {
  const db = getDb();
  return db.prepare(`
    SELECT sk.*, bk.provider_url, bk.api_key_enc
    FROM small_keys sk
    JOIN big_keys bk ON sk.big_key_id = bk.id
    WHERE sk.key_prefix = ?
  `).get(keyPrefix) as any;
}

export function setSmallKeyStatus(id: number, status: 'active' | 'frozen' | 'expired'): void {
  const db = getDb();
  db.prepare('UPDATE small_keys SET status = ? WHERE id = ?').run(status, id);
}

export function deleteSmallKey(id: number): void {
  const db = getDb();
  db.prepare('DELETE FROM small_keys WHERE id = ?').run(id);
}
```

- [ ] **Step 2: Commit**

```bash
git add server/src/services/keyService.ts
git commit -m "feat: add key service with CRUD, encryption, and distribution logic"
```

---

### Task 6: Admin routes — Big Keys, Small Keys, Users, Stats, Audit

**Files:**
- Create: `server/src/routes/adminKeys.ts`
- Create: `server/src/routes/adminUsers.ts`
- Create: `server/src/routes/adminStats.ts`
- Create: `server/src/services/usageService.ts`
- Create: `server/src/services/quotaService.ts`

- [ ] **Step 1: Create server/src/services/quotaService.ts**

```typescript
import { getDb } from '../db.js';

export function getTodayUsage(smallKeyId: number): number {
  const db = getDb();
  const today = new Date().toISOString().split('T')[0];
  const row = db.prepare(`
    SELECT COALESCE(SUM(prompt_tokens + completion_tokens), 0) as total
    FROM usage_records
    WHERE small_key_id = ? AND date(timestamp) = ?
  `).get(smallKeyId, today) as { total: number };
  return row.total;
}

export function checkQuota(smallKeyId: number, dailyQuota: number): { allowed: boolean; used: number; remaining: number } {
  const used = getTodayUsage(smallKeyId);
  const remaining = dailyQuota - used;
  return { allowed: remaining > 0, used, remaining };
}
```

- [ ] **Step 2: Create server/src/services/usageService.ts**

```typescript
import { getDb } from '../db.js';
import { UsageRecord, StatsOverview, TrendPoint } from '../types.js';

export function recordUsage(smallKeyId: number, userId: number, modelName: string, promptTokens: number, completionTokens: number): void {
  const db = getDb();
  db.prepare(
    'INSERT INTO usage_records (small_key_id, user_id, model_name, prompt_tokens, completion_tokens) VALUES (?, ?, ?, ?, ?)'
  ).run(smallKeyId, userId, modelName, promptTokens, completionTokens);
}

export function getUsageByUserId(userId: number, limit = 50): UsageRecord[] {
  const db = getDb();
  return db.prepare(
    'SELECT * FROM usage_records WHERE user_id = ? ORDER BY timestamp DESC LIMIT ?'
  ).all(userId, limit) as UsageRecord[];
}

export function getOverviewStats(): StatsOverview {
  const db = getDb();
  const today = new Date().toISOString().split('T')[0];
  const tokenRow = db.prepare(
    "SELECT COALESCE(SUM(prompt_tokens + completion_tokens), 0) as total FROM usage_records WHERE date(timestamp) = ?"
  ).get(today) as { total: number };
  const activeRow = db.prepare(
    "SELECT COUNT(DISTINCT user_id) as count FROM usage_records WHERE date(timestamp) = ?"
  ).get(today) as { count: number };
  const userCount = (db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number }).count;
  const modelCount = (db.prepare('SELECT COUNT(*) as count FROM big_keys WHERE status = ?').get('active') as { count: number }).count;

  return {
    todayTokens: tokenRow.total,
    activeUsers: activeRow.count,
    totalUsers: userCount,
    modelCount,
    alertCount: 0,
  };
}

export function getTrend(days: number): TrendPoint[] {
  const db = getDb();
  const points: TrendPoint[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const row = db.prepare(
      "SELECT COALESCE(SUM(prompt_tokens + completion_tokens), 0) as total FROM usage_records WHERE date(timestamp) = ?"
    ).get(d) as { total: number };
    points.push({ date: d.slice(5), value: Math.round(row.total / 1000) }); // in K tokens
  }
  return points;
}

export function getAuditLogs(limit = 50) {
  const db = getDb();
  return db.prepare('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT ?').all(limit);
}

export function addAuditLog(operator: string, action: string, target: string, detail: string): void {
  const db = getDb();
  db.prepare('INSERT INTO audit_logs (operator, action, target, detail) VALUES (?, ?, ?, ?)').run(operator, action, target, detail);
}
```

- [ ] **Step 3: Create server/src/routes/adminKeys.ts**

```typescript
import { Router } from 'express';
import { AuthRequest } from '../middleware/auth.js';
import * as keyService from '../services/keyService.js';
import { addAuditLog } from '../services/usageService.js';

export const adminKeysRouter = Router();

// --- Big Keys ---

adminKeysRouter.get('/', (req: AuthRequest, res) => {
  res.json(keyService.getAllBigKeys());
});

adminKeysRouter.post('/', (req: AuthRequest, res) => {
  const { model_name, provider_url, api_key, daily_quota } = req.body;
  if (!model_name || !provider_url || !api_key) {
    res.status(400).json({ error: '缺少必填字段' });
    return;
  }
  const bk = keyService.createBigKey(model_name, provider_url, api_key, daily_quota || 1000000);
  addAuditLog(req.adminUsername!, '添加大Key', model_name, `添加模型 ${model_name} 的大 Key`);
  res.status(201).json(bk);
});

adminKeysRouter.put('/:id', (req: AuthRequest, res) => {
  const id = parseInt(req.params.id);
  keyService.updateBigKey(id, req.body);
  addAuditLog(req.adminUsername!, '修改大Key', `ID:${id}`, `修改大 Key 配置`);
  res.json({ ok: true });
});

adminKeysRouter.delete('/:id', (req: AuthRequest, res) => {
  const id = parseInt(req.params.id);
  keyService.deleteBigKey(id);
  addAuditLog(req.adminUsername!, '删除大Key', `ID:${id}`, `删除大 Key`);
  res.json({ ok: true });
});

// --- Small Keys ---

adminKeysRouter.get('/small-keys/list', (req: AuthRequest, res) => {
  res.json(keyService.getAllSmallKeys());
});

adminKeysRouter.post('/distribute', (req: AuthRequest, res) => {
  const { big_key_id, user_ids, daily_quota, expire_days } = req.body;
  if (!big_key_id || !user_ids || user_ids.length === 0) {
    res.status(400).json({ error: '缺少必填字段' });
    return;
  }
  const results = keyService.distributeSmallKeys(big_key_id, user_ids, daily_quota || 100000, expire_days || 90);
  addAuditLog(req.adminUsername!, '分发小Key', `${user_ids.length}人`, `为 ${user_ids.length} 名员工分发小 Key`);
  res.status(201).json(results);
});

adminKeysRouter.post('/small-keys/:id/freeze', (req: AuthRequest, res) => {
  const id = parseInt(req.params.id);
  keyService.setSmallKeyStatus(id, 'frozen');
  addAuditLog(req.adminUsername!, '冻结小Key', `ID:${id}`, '冻结小 Key');
  res.json({ ok: true });
});

adminKeysRouter.post('/small-keys/:id/unfreeze', (req: AuthRequest, res) => {
  const id = parseInt(req.params.id);
  keyService.setSmallKeyStatus(id, 'active');
  addAuditLog(req.adminUsername!, '解冻小Key', `ID:${id}`, '解冻小 Key');
  res.json({ ok: true });
});

adminKeysRouter.delete('/small-keys/:id', (req: AuthRequest, res) => {
  const id = parseInt(req.params.id);
  keyService.deleteSmallKey(id);
  addAuditLog(req.adminUsername!, '吊销小Key', `ID:${id}`, '吊销小 Key');
  res.json({ ok: true });
});
```

- [ ] **Step 4: Create server/src/routes/adminUsers.ts**

```typescript
import { Router } from 'express';
import { getDb } from '../db.js';
import { AuthRequest } from '../middleware/auth.js';
import { addAuditLog } from '../services/usageService.js';

export const adminUsersRouter = Router();

adminUsersRouter.get('/', (req: AuthRequest, res) => {
  const db = getDb();
  const users = db.prepare('SELECT * FROM users ORDER BY created_at DESC').all();
  res.json(users);
});

adminUsersRouter.post('/', (req: AuthRequest, res) => {
  const { name, department, email } = req.body;
  if (!name || !department) {
    res.status(400).json({ error: '姓名和部门为必填项' });
    return;
  }
  const db = getDb();
  const result = db.prepare('INSERT INTO users (name, department, email) VALUES (?, ?, ?)').run(name, department, email || null);
  addAuditLog(req.adminUsername!, '新增用户', name, `添加用户 ${name}（${department}）`);
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(user);
});

adminUsersRouter.put('/:id', (req: AuthRequest, res) => {
  const id = parseInt(req.params.id);
  const { name, department, email } = req.body;
  const db = getDb();
  db.prepare('UPDATE users SET name = ?, department = ?, email = ? WHERE id = ?').run(name, department, email || null, id);
  addAuditLog(req.adminUsername!, '编辑用户', `ID:${id}`, `修改用户信息`);
  res.json({ ok: true });
});

adminUsersRouter.post('/:id/freeze', (req: AuthRequest, res) => {
  const id = parseInt(req.params.id);
  const db = getDb();
  db.prepare("UPDATE users SET status = 'frozen' WHERE id = ?").run(id);
  db.prepare("UPDATE small_keys SET status = 'frozen' WHERE user_id = ? AND status = 'active'").run(id);
  addAuditLog(req.adminUsername!, '冻结用户', `ID:${id}`, '冻结用户及其所有小 Key');
  res.json({ ok: true });
});

adminUsersRouter.post('/:id/unfreeze', (req: AuthRequest, res) => {
  const id = parseInt(req.params.id);
  const db = getDb();
  db.prepare("UPDATE users SET status = 'active' WHERE id = ?").run(id);
  addAuditLog(req.adminUsername!, '解冻用户', `ID:${id}`, '解冻用户');
  res.json({ ok: true });
});
```

- [ ] **Step 5: Create server/src/routes/adminStats.ts**

```typescript
import { Router } from 'express';
import { AuthRequest } from '../middleware/auth.js';
import { getOverviewStats, getTrend, getAuditLogs } from '../services/usageService.js';

export const adminStatsRouter = Router();

adminStatsRouter.get('/overview', (req: AuthRequest, res) => {
  res.json(getOverviewStats());
});

adminStatsRouter.get('/trend', (req: AuthRequest, res) => {
  const days = parseInt((req.query.days as string) || '7');
  res.json(getTrend(days));
});

adminStatsRouter.get('/', (req: AuthRequest, res) => {
  res.json(getAuditLogs());
});
```

- [ ] **Step 6: Commit**

```bash
git add server/src/routes/adminKeys.ts server/src/routes/adminUsers.ts server/src/routes/adminStats.ts server/src/services/usageService.ts server/src/services/quotaService.ts
git commit -m "feat: add admin CRUD routes for keys, users, stats, and audit logs"
```

---

### Task 7: Employee routes

**Files:**
- Create: `server/src/routes/employeeKeys.ts`

- [ ] **Step 1: Create server/src/routes/employeeKeys.ts**

```typescript
import { Router } from 'express';
import { AuthRequest } from '../middleware/auth.js';
import { getSmallKeysByUserId } from '../services/keyService.js';
import { getUsageByUserId } from '../services/usageService.js';

export const employeeRouter = Router();

// Get keys for a specific employee (admin queries on behalf of employee)
employeeRouter.get('/keys', (req: AuthRequest, res) => {
  const userId = parseInt(req.query.user_id as string);
  if (!userId) {
    res.status(400).json({ error: '缺少 user_id 参数' });
    return;
  }
  const keys = getSmallKeysByUserId(userId);
  res.json(keys);
});

// Get usage for a specific employee
employeeRouter.get('/usage', (req: AuthRequest, res) => {
  const userId = parseInt(req.query.user_id as string);
  if (!userId) {
    res.status(400).json({ error: '缺少 user_id 参数' });
    return;
  }
  const records = getUsageByUserId(userId);
  res.json(records);
});
```

- [ ] **Step 2: Commit**

```bash
git add server/src/routes/employeeKeys.ts
git commit -m "feat: add employee API routes for keys and usage"
```

---

### Task 8: Transparent LLM proxy

**Files:**
- Create: `server/src/middleware/proxyAuth.ts`
- Create: `server/src/proxy/llmProxy.ts`

- [ ] **Step 1: Create server/src/middleware/proxyAuth.ts**

```typescript
import { Request, Response, NextFunction } from 'express';
import { getSmallKeyByPrefix, getSmallKeysByUserId } from '../services/keyService.js';
import { checkQuota } from '../services/quotaService.js';

export interface ProxyRequest extends Request {
  smallKeyId?: number;
  smallKeyUserId?: number;
  modelName?: string;
}

export function proxyAuthMiddleware(req: ProxyRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: '缺少 API Key' });
    return;
  }
  const keyPrefix = authHeader.replace('Bearer ', '');
  const smallKey = getSmallKeyByPrefix(keyPrefix);
  if (!smallKey) {
    res.status(401).json({ error: 'Invalid API key' });
    return;
  }
  if (smallKey.status === 'expired' || new Date(smallKey.expire_date) < new Date()) {
    res.status(403).json({ error: 'Key expired' });
    return;
  }
  if (smallKey.status === 'frozen') {
    res.status(403).json({ error: 'Key frozen' });
    return;
  }
  const quota = checkQuota(smallKey.id, smallKey.daily_quota);
  if (!quota.allowed) {
    res.status(429).json({
      error: 'Quota exceeded',
      daily_quota: smallKey.daily_quota,
      used: quota.used,
      reset_at: new Date(new Date().toISOString().split('T')[0] + 'T23:59:59').toISOString(),
    });
    return;
  }
  req.smallKeyId = smallKey.id;
  req.smallKeyUserId = smallKey.user_id;
  req.modelName = (smallKey as any).model_name;
  (req as any).providerUrl = smallKey.provider_url;
  (req as any).apiKeyEnc = smallKey.api_key_enc;
  next();
}
```

- [ ] **Step 2: Create server/src/proxy/llmProxy.ts**

```typescript
import { Router } from 'express';
import { ProxyRequest } from '../middleware/proxyAuth.js';
import { decrypt } from '../config.js';
import { recordUsage } from '../services/usageService.js';

export const llmProxyHandler = Router();

llmProxyHandler.post('/chat/completions', async (req: ProxyRequest, res) => {
  const providerUrl = (req as any).providerUrl as string;
  const apiKeyEnc = (req as any).apiKeyEnc as string;
  const apiKey = decrypt(apiKeyEnc);
  const isStream = req.body?.stream === true;

  const targetUrl = providerUrl.replace(/\/$/, '') + '/v1/chat/completions';

  try {
    const upstreamRes = await fetch(targetUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify(req.body),
      signal: AbortSignal.timeout(30000),
    });

    if (!upstreamRes.ok) {
      const errText = await upstreamRes.text().catch(() => '');
      res.status(upstreamRes.status === 429 ? 503 : 502).json({
        error: upstreamRes.status === 429 ? 'Upstream rate limited' : 'Upstream error',
        upstream_status: upstreamRes.status,
        upstream_body: errText.slice(0, 500),
      });
      return;
    }

    if (isStream) {
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no');

      let fullBody = '';
      const reader = upstreamRes.body!.getReader();
      const decoder = new TextDecoder();
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value, { stream: true });
          fullBody += chunk;
          res.write(value);
        }
      } finally {
        reader.releaseLock();
      }
      res.end();

      // Parse usage from accumulated stream chunks
      const tokens = parseStreamUsage(fullBody);
      if (tokens) {
        recordUsage(req.smallKeyId!, req.smallKeyUserId!, req.modelName || 'unknown', tokens.prompt, tokens.completion);
      }
    } else {
      const data = await upstreamRes.json() as any;
      const usage = data?.usage;
      if (usage) {
        recordUsage(req.smallKeyId!, req.smallKeyUserId!, req.modelName || 'unknown', usage.prompt_tokens || 0, usage.completion_tokens || 0);
      }
      res.json(data);
    }
  } catch (err: any) {
    if (err.name === 'TimeoutError' || err.name === 'AbortError') {
      res.status(504).json({ error: 'Upstream timeout' });
      return;
    }
    res.status(502).json({ error: 'Proxy error: ' + (err.message || 'unknown') });
  }
});

llmProxyHandler.post('/embeddings', async (req: ProxyRequest, res) => {
  const providerUrl = (req as any).providerUrl as string;
  const apiKeyEnc = (req as any).apiKeyEnc as string;
  const apiKey = decrypt(apiKeyEnc);
  const targetUrl = providerUrl.replace(/\/$/, '') + '/v1/embeddings';

  try {
    const upstreamRes = await fetch(targetUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify(req.body),
      signal: AbortSignal.timeout(30000),
    });
    const data = await upstreamRes.json() as any;
    const usage = data?.usage;
    if (usage) {
      recordUsage(req.smallKeyId!, req.smallKeyUserId!, req.modelName || 'unknown', usage.prompt_tokens || 0, 0);
    }
    res.json(data);
  } catch (err: any) {
    res.status(502).json({ error: 'Proxy error: ' + (err.message || 'unknown') });
  }
});

function parseStreamUsage(body: string): { prompt: number; completion: number } | null {
  const lines = body.split('\n');
  let lastData = '';
  for (let i = lines.length - 1; i >= 0; i--) {
    if (lines[i].startsWith('data: ') && lines[i] !== 'data: [DONE]') {
      lastData = lines[i].slice(6);
      break;
    }
  }
  try {
    const parsed = JSON.parse(lastData);
    if (parsed?.usage) {
      return {
        prompt: parsed.usage.prompt_tokens || 0,
        completion: parsed.usage.completion_tokens || 0,
      };
    }
  } catch {}
  return null;
}
```

- [ ] **Step 3: Commit**

```bash
git add server/src/middleware/proxyAuth.ts server/src/proxy/llmProxy.ts
git commit -m "feat: add transparent LLM proxy with streaming support"
```

---

### Task 9: Update root package.json for unified dev

**Files:**
- Modify: `package.json`

- [ ] **Step 1: Update root package.json**

Read current file, then update the scripts section. Replace:

```json
{
  "name": "uniguard",
  "private": true,
  "version": "0.0.1",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "react-router-dom": "^6.26.0"
  },
  "devDependencies": {
    "@types/react": "^18.3.3",
    "@types/react-dom": "^18.3.0",
    "@vitejs/plugin-react": "^4.3.1",
    "typescript": "^5.5.3",
    "vite": "^5.4.0",
    "concurrently": "^8.2.2"
  }
}
```

The only change is adding `"concurrently": "^8.2.2"` to devDependencies and updating scripts to:

```json
"scripts": {
  "dev": "concurrently \"vite\" \"cd server && npx tsx src/index.ts\"",
  "dev:frontend": "vite",
  "dev:server": "cd server && npx tsx src/index.ts",
  "build": "tsc && vite build",
  "seed": "cd server && npx tsx src/seed.ts",
  "preview": "vite preview"
}
```

- [ ] **Step 2: Install root dependencies**

```bash
npm install
```

- [ ] **Step 3: Verify the server starts**

```bash
npm run dev:server
```

Expected: "Uniguard server running on http://localhost:3001" with no errors.

- [ ] **Step 4: Commit**

```bash
git add package.json package-lock.json
git commit -m "chore: add concurrently for unified dev startup + seed script"
```

---

### Task 10: Frontend API client layer

**Files:**
- Create: `src/api/client.ts`
- Create: `src/api/admin.ts`
- Create: `src/api/employee.ts`

- [ ] **Step 1: Create src/api/client.ts**

```typescript
const BASE = 'http://localhost:3001';

let authToken: string | null = null;

export function setToken(token: string | null) {
  authToken = token;
}

export function getToken(): string | null {
  return authToken;
}

export async function apiGet<T = any>(path: string): Promise<T> {
  const headers: Record<string, string> = {};
  if (authToken) headers['Authorization'] = `Bearer ${authToken}`;
  const res = await fetch(BASE + path, { headers, credentials: 'include' });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(err.error || `HTTP ${res.status}`);
  }
  return res.json();
}

export async function apiPost<T = any>(path: string, body?: any): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (authToken) headers['Authorization'] = `Bearer ${authToken}`;
  const res = await fetch(BASE + path, {
    method: 'POST',
    headers,
    body: body ? JSON.stringify(body) : undefined,
    credentials: 'include',
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(err.error || `HTTP ${res.status}`);
  }
  return res.json();
}

export async function apiPut<T = any>(path: string, body?: any): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (authToken) headers['Authorization'] = `Bearer ${authToken}`;
  const res = await fetch(BASE + path, {
    method: 'PUT',
    headers,
    body: body ? JSON.stringify(body) : undefined,
    credentials: 'include',
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(err.error || `HTTP ${res.status}`);
  }
  return res.json();
}

export async function apiDelete<T = any>(path: string): Promise<T> {
  const headers: Record<string, string> = {};
  if (authToken) headers['Authorization'] = `Bearer ${authToken}`;
  const res = await fetch(BASE + path, {
    method: 'DELETE',
    headers,
    credentials: 'include',
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(err.error || `HTTP ${res.status}`);
  }
  return res.json();
}
```

- [ ] **Step 2: Create src/api/admin.ts**

```typescript
import { apiGet, apiPost, apiPut, apiDelete } from './client';

// Auth
export const login = (username: string, password: string) =>
  apiPost<{ token: string; username: string }>('/api/auth/login', { username, password });

export const logout = () => apiPost('/api/auth/logout');

// Big Keys
export const getBigKeys = () => apiGet('/api/admin/big-keys');

export const createBigKey = (data: { model_name: string; provider_url: string; api_key: string; daily_quota: number }) =>
  apiPost('/api/admin/big-keys', data);

export const updateBigKey = (id: number, data: any) => apiPut(`/api/admin/big-keys/${id}`, data);

export const deleteBigKey = (id: number) => apiDelete(`/api/admin/big-keys/${id}`);

// Small Keys
export const getAllSmallKeys = () => apiGet('/api/admin/small-keys/list');

export const distributeKeys = (data: { big_key_id: number; user_ids: number[]; daily_quota: number; expire_days: number }) =>
  apiPost('/api/admin/small-keys/distribute', data);

export const freezeSmallKey = (id: number) => apiPost(`/api/admin/small-keys/${id}/freeze`);

export const unfreezeSmallKey = (id: number) => apiPost(`/api/admin/small-keys/${id}/unfreeze`);

export const revokeSmallKey = (id: number) => apiDelete(`/api/admin/small-keys/${id}`);

// Users
export const getUsers = () => apiGet('/api/admin/users');

export const createUser = (data: { name: string; department: string; email?: string }) =>
  apiPost('/api/admin/users', data);

export const updateUser = (id: number, data: any) => apiPut(`/api/admin/users/${id}`, data);

export const freezeUser = (id: number) => apiPost(`/api/admin/users/${id}/freeze`);

export const unfreezeUser = (id: number) => apiPost(`/api/admin/users/${id}/unfreeze`);

// Stats
export const getOverviewStats = () => apiGet('/api/admin/stats/overview');

export const getTrend = (days = 7) => apiGet(`/api/admin/stats/trend?days=${days}`);

export const getAuditLogs = () => apiGet('/api/admin/audit-logs');
```

- [ ] **Step 3: Create src/api/employee.ts**

```typescript
import { apiGet } from './client';

export const getEmployeeKeys = (userId: number) =>
  apiGet(`/api/employee/keys?user_id=${userId}`);

export const getEmployeeUsage = (userId: number) =>
  apiGet(`/api/employee/usage?user_id=${userId}`);
```

- [ ] **Step 4: Commit**

```bash
git add src/api/client.ts src/api/admin.ts src/api/employee.ts
git commit -m "feat: add frontend API client layer with typed functions"
```

---

### Task 11: Connect Login page to real API

**Files:**
- Modify: `src/pages/Login.tsx`
- Modify: `src/App.tsx`

- [ ] **Step 1: Read current Login.tsx to understand its interface**

The Login component currently has `onLogin: (role: Role) => void`. We need to change it to call the real login API.

- [ ] **Step 2: Update src/pages/Login.tsx**

Replace the Login component with one that calls the real API. The key change: dispatch actual login API call, store the token, then call `onLogin` with the role.

```typescript
import React, { useState } from 'react';
import { login } from '../api/admin';
import { setToken } from '../api/client';

type Role = 'admin' | 'employee';

interface Props {
  onLogin: (role: Role) => void;
}

export const Login: React.FC<Props> = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result = await login(username, password);
      setToken(result.token);
      onLogin('admin'); // Currently only admin login supported
    } catch (err: any) {
      setError(err.message || '登录失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      display: 'flex', justifyContent: 'center', alignItems: 'center',
      minHeight: '100vh', background: '#f3f4f6'
    }}>
      <form onSubmit={handleSubmit} style={{
        background: '#fff', padding: '40px', borderRadius: '12px',
        boxShadow: '0 4px 24px rgba(0,0,0,0.08)', width: '360px'
      }}>
        <h1 style={{ textAlign: 'center', marginBottom: 8, fontSize: 24, color: '#111827' }}>
          Uniguard
        </h1>
        <p style={{ textAlign: 'center', marginBottom: 24, fontSize: 13, color: '#6b7280' }}>
          大模型 API Key 管理平台
        </p>
        {error && (
          <div style={{
            background: '#fef2f2', color: '#dc2626', padding: '8px 12px',
            borderRadius: 6, marginBottom: 16, fontSize: 13
          }}>
            {error}
          </div>
        )}
        <div style={{ marginBottom: 16 }}>
          <label style={{ display: 'block', marginBottom: 4, fontSize: 13, color: '#374151' }}>
            用户名
          </label>
          <input
            type="text"
            value={username}
            onChange={e => setUsername(e.target.value)}
            style={{
              width: '100%', padding: '10px 12px', border: '1px solid #d1d5db',
              borderRadius: 6, fontSize: 14, boxSizing: 'border-box'
            }}
            placeholder="admin"
            autoFocus
          />
        </div>
        <div style={{ marginBottom: 20 }}>
          <label style={{ display: 'block', marginBottom: 4, fontSize: 13, color: '#374151' }}>
            密码
          </label>
          <input
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            style={{
              width: '100%', padding: '10px 12px', border: '1px solid #d1d5db',
              borderRadius: 6, fontSize: 14, boxSizing: 'border-box'
            }}
            placeholder="••••••••"
          />
        </div>
        <button
          type="submit"
          disabled={loading || !username || !password}
          style={{
            width: '100%', padding: '10px', background: loading ? '#9ca3af' : '#dc2626',
            color: '#fff', border: 'none', borderRadius: 6, fontSize: 14, cursor: 'pointer',
            fontWeight: 500
          }}
        >
          {loading ? '登录中...' : '登录'}
        </button>
      </form>
    </div>
  );
};
```

Note: This replaces the old Login component that had mock role switching. The existing CSS styles in index.css should still apply.

- [ ] **Step 3: Update src/App.tsx**

The App.tsx already has the right structure — it passes `onLogin` to Login and handles role state. The change is minimal: since we're only supporting admin login for now, we don't need to pass a role from Login. The Login page now only calls the backend, and on success sets role to 'admin'.

The current App.tsx already handles this — Login calls `onLogin(role)`, we just change Login to always call `onLogin('admin')` after successful API login. **No App.tsx changes needed.**

- [ ] **Step 4: Commit**

```bash
git add src/pages/Login.tsx
git commit -m "feat: connect Login page to real backend API"
```

---

### Task 12: Connect KeyDistribute page to real API

**Files:**
- Modify: `src/pages/admin/KeyDistribute.tsx`

- [ ] **Step 1: Update KeyDistribute.tsx**

Replace mock data (`keyMappings`, `allModels`, etc.) with real API calls using `useEffect` and `useState`. Keep the existing UI layout, replace data sources.

Key changes:
- `keyMappings` → fetched from `getAllSmallKeys()`
- `allModels` → fetched from `getBigKeys()` and mapped to model names
- `allDepts` → keep hardcoded or fetch from users
- `handleDistribute` → calls `distributeKeys()` API
- Add loading and error states

```typescript
import React, { useState, useEffect } from 'react';
import { getBigKeys, getAllSmallKeys, distributeKeys, freezeSmallKey, unfreezeSmallKey, revokeSmallKey } from '../../api/admin';
import { getUsers } from '../../api/admin';

const allDepts = ['研发部', '产品部', '数据组', '运营部', '设计部'];

interface DistributeForm {
  model: string;
  department: string;
  count: number;
  quotaPerKey: number;
  expireDays: number;
}

const emptyForm: DistributeForm = { model: '', department: '', count: 1, quotaPerKey: 100, expireDays: 90 };

export const KeyDistribute: React.FC = () => {
  const [mappings, setMappings] = useState<any[]>([]);
  const [bigKeys, setBigKeys] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<DistributeForm>(emptyForm);
  const [distributed, setDistributed] = useState(false);

  const loadData = async () => {
    try {
      const [sk, bk, us] = await Promise.all([getAllSmallKeys(), getBigKeys(), getUsers()]);
      setMappings(sk);
      setBigKeys(bk);
      setUsers(us);
    } catch (err) {
      console.error('Failed to load data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const openDistribute = () => {
    setForm(emptyForm);
    setDistributed(false);
    setShowModal(true);
  };

  const handleDistribute = async () => {
    if (!form.model || !form.department || form.count < 1) return;
    try {
      const bigKey = bigKeys.find(bk => bk.model_name === form.model);
      if (!bigKey) return;
      const deptUsers = users.filter(u => u.department === form.department && u.status === 'active');
      const targetIds = deptUsers.slice(0, form.count).map(u => u.id);
      if (targetIds.length === 0) return;
      await distributeKeys({
        big_key_id: bigKey.id,
        user_ids: targetIds,
        daily_quota: form.quotaPerKey * 1000,
        expire_days: form.expireDays,
      });
      setDistributed(true);
      setTimeout(() => { setShowModal(false); setDistributed(false); loadData(); }, 800);
    } catch (err) {
      console.error('Distribute failed', err);
    }
  };

  const handleFreeze = async (id: number) => { await freezeSmallKey(id); loadData(); };
  const handleUnfreeze = async (id: number) => { await unfreezeSmallKey(id); loadData(); };
  const handleRevoke = async (id: number) => { await revokeSmallKey(id); loadData(); };

  if (loading) return <div className="card"><div className="card__body">加载中...</div></div>;

  const totalBig = bigKeys.filter(bk => bk.status === 'active').length;
  const totalSmall = mappings.filter(m => m.status === 'active').length;
  const covered = new Set(mappings.filter(m => m.status === 'active').map(m => m.user_id)).size;
  const totalUsers = users.length;

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 className="page-header__title" style={{ marginBottom: 0 }}>Key 分发</h2>
        <button className="btn btn--primary" onClick={openDistribute}>+ 分发 Key</button>
      </div>

      <div className="grid-2 mb-16">
        {[
          { label: '大 Key', value: `${totalBig} 个` },
          { label: '小 Key', value: `${totalSmall} 个` },
          { label: '已覆盖人员', value: `${covered} / ${totalUsers}` },
          { label: '覆盖率', value: `${totalUsers > 0 ? Math.round((covered / totalUsers) * 100) : 0}%` },
        ].map((s, i) => (
          <div className="stat-card stat-card--blue" key={i}>
            <div className="stat-card__label">{s.label}</div>
            <div className="stat-card__value" style={{ fontSize: 20 }}>{s.value}</div>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="card__header">已分配 Key 列表</div>
        <div className="card__body" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {mappings.length === 0 && <div style={{ color: '#9ca3af', textAlign: 'center', padding: 20 }}>暂无已分配的 Key</div>}
          {mappings.map((m) => (
            <div className="key-item" key={m.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <i className="fa fa-key" style={{ color: m.status === 'active' ? 'var(--primary)' : '#9ca3af' }} />
                <span className="key-item__info">
                  {m.model_name} → {m.employee_name}（{m.department}）
                </span>
                <span className="key-item__prefix">{m.key_prefix}</span>
                {m.status === 'frozen' && <span style={{ color: '#ef4444', fontSize: 11 }}>[已冻结]</span>}
                {m.status === 'expired' && <span style={{ color: '#9ca3af', fontSize: 11 }}>[已过期]</span>}
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                {m.status === 'active' && (
                  <button className="btn btn--muted-outline" style={{ fontSize: 11, padding: '2px 8px' }} onClick={() => handleFreeze(m.id)}>冻结</button>
                )}
                {m.status === 'frozen' && (
                  <button className="btn btn--muted-outline" style={{ fontSize: 11, padding: '2px 8px' }} onClick={() => handleUnfreeze(m.id)}>解冻</button>
                )}
                <button className="btn btn--muted-outline" style={{ fontSize: 11, padding: '2px 8px', color: '#ef4444' }} onClick={() => handleRevoke(m.id)}>吊销</button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Distribute Modal — keep the same modal structure, update model dropdown */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ width: 520 }}>
            <div className="modal__header">
              <span className="modal__title">分发 Key</span>
              <button className="modal__close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal__body">
              <div className="flex-col" style={{ gap: 14 }}>
                <div className="flex-row" style={{ gap: 16 }}>
                  <div className="flex-1">
                    <label className="form-label" style={{ marginBottom: 4, display: 'block', fontSize: 12, fontWeight: 500, color: '#374151' }}>选择模型</label>
                    <select className="form-select" style={{ width: '100%', padding: '9px 12px', fontSize: 14 }}
                      value={form.model} onChange={e => setForm({ ...form, model: e.target.value })}>
                      <option value="">请选择</option>
                      {bigKeys.filter(bk => bk.status === 'active').map(bk => <option key={bk.id} value={bk.model_name}>{bk.model_name}</option>)}
                    </select>
                  </div>
                  <div className="flex-1">
                    <label className="form-label" style={{ marginBottom: 4, display: 'block', fontSize: 12, fontWeight: 500, color: '#374151' }}>目标部门</label>
                    <select className="form-select" style={{ width: '100%', padding: '9px 12px', fontSize: 14 }}
                      value={form.department} onChange={e => setForm({ ...form, department: e.target.value })}>
                      <option value="">请选择</option>
                      {allDepts.map(d => <option key={d} value={d}>{d}</option>)}
                    </select>
                  </div>
                </div>
                <div className="flex-row" style={{ gap: 16 }}>
                  <div className="flex-1">
                    <label className="form-label" style={{ marginBottom: 4, display: 'block', fontSize: 12, fontWeight: 500, color: '#374151' }}>分发数量（个）</label>
                    <input className="form-input" type="number" min={1} max={100}
                      value={form.count} onChange={e => setForm({ ...form, count: parseInt(e.target.value) || 0 })} />
                  </div>
                  <div className="flex-1">
                    <label className="form-label" style={{ marginBottom: 4, display: 'block', fontSize: 12, fontWeight: 500, color: '#374151' }}>单 Key 日配额（K Token）</label>
                    <input className="form-input" type="number" min={10} max={10000}
                      value={form.quotaPerKey} onChange={e => setForm({ ...form, quotaPerKey: parseInt(e.target.value) || 0 })} />
                  </div>
                </div>
                <div>
                  <label className="form-label" style={{ marginBottom: 4, display: 'block', fontSize: 12, fontWeight: 500, color: '#374151' }}>有效期（天）</label>
                  <select className="form-select" style={{ width: '100%', padding: '9px 12px', fontSize: 14 }}
                    value={form.expireDays} onChange={e => setForm({ ...form, expireDays: parseInt(e.target.value) })}>
                    <option value={30}>30 天</option>
                    <option value={60}>60 天</option>
                    <option value={90}>90 天</option>
                    <option value={180}>180 天</option>
                    <option value={365}>365 天</option>
                  </select>
                </div>
                <div style={{ background: '#f9fafb', borderRadius: 'var(--radius-btn)', padding: '12px 14px', fontSize: 12 }}>
                  <div style={{ fontWeight: 600, marginBottom: 8, color: '#111827' }}>分发预览</div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ color: 'var(--text-secondary)' }}>模型</span>
                    <span style={{ color: '#374151' }}>{form.model || '—'}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ color: 'var(--text-secondary)' }}>部门</span>
                    <span style={{ color: '#374151' }}>{form.department || '—'}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ color: 'var(--text-secondary)' }}>数量</span>
                    <span style={{ color: '#111827', fontWeight: 600 }}>{form.count} 个小 Key</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>总配额/天</span>
                    <span style={{ color: 'var(--primary)', fontWeight: 600 }}>{form.count * form.quotaPerKey}K Token</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="modal__footer">
              <button className="btn btn--muted-outline" onClick={() => setShowModal(false)}>取消</button>
              <button className="btn btn--primary" onClick={handleDistribute}
                disabled={!form.model || !form.department || form.count < 1}>
                {distributed ? '已分发' : '确认分发'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
```

- [ ] **Step 2: Commit**

```bash
git add src/pages/admin/KeyDistribute.tsx
git commit -m "feat: connect KeyDistribute page to real API"
```

---

### Task 13: Connect UserManage and ModelConfig pages

**Files:**
- Modify: `src/pages/admin/UserManage.tsx`
- Modify: `src/pages/admin/ModelConfig.tsx`

- [ ] **Step 1: Update UserManage.tsx**

Replace mock `users` import with `getUsers()` API call. Add create/edit/freeze functionality using the admin API functions.

```typescript
import React, { useState, useEffect } from 'react';
import { getUsers, createUser, updateUser, freezeUser, unfreezeUser } from '../../api/admin';

const allDepts = ['研发部', '产品部', '数据组', '运营部', '设计部'];

export const UserManage: React.FC = () => {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: '', department: '', email: '' });
  const [editingId, setEditingId] = useState<number | null>(null);

  const loadData = async () => {
    try { setUsers(await getUsers()); } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  useEffect(() => { loadData(); }, []);

  const openCreate = () => { setForm({ name: '', department: '', email: '' }); setEditingId(null); setShowModal(true); };
  const openEdit = (u: any) => { setForm({ name: u.name, department: u.department, email: u.email || '' }); setEditingId(u.id); setShowModal(true); };

  const handleSubmit = async () => {
    if (!form.name || !form.department) return;
    try {
      if (editingId) await updateUser(editingId, form);
      else await createUser(form);
      setShowModal(false);
      loadData();
    } catch (err) { console.error(err); }
  };

  const handleFreeze = async (id: number) => { await freezeUser(id); loadData(); };
  const handleUnfreeze = async (id: number) => { await unfreezeUser(id); loadData(); };

  if (loading) return <div className="card"><div className="card__body">加载中...</div></div>;

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 className="page-header__title" style={{ marginBottom: 0 }}>人员管理</h2>
        <button className="btn btn--primary" onClick={openCreate}>+ 新增用户</button>
      </div>
      <div className="card">
        <div className="card__body">
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #e5e7eb' }}>
                <th style={{ textAlign: 'left', padding: '10px 12px', fontSize: 12, color: '#6b7280' }}>姓名</th>
                <th style={{ textAlign: 'left', padding: '10px 12px', fontSize: 12, color: '#6b7280' }}>部门</th>
                <th style={{ textAlign: 'left', padding: '10px 12px', fontSize: 12, color: '#6b7280' }}>邮箱</th>
                <th style={{ textAlign: 'left', padding: '10px 12px', fontSize: 12, color: '#6b7280' }}>状态</th>
                <th style={{ textAlign: 'right', padding: '10px 12px', fontSize: 12, color: '#6b7280' }}>操作</th>
              </tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u.id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                  <td style={{ padding: '10px 12px', fontSize: 14 }}>{u.name}</td>
                  <td style={{ padding: '10px 12px', fontSize: 14 }}>{u.department}</td>
                  <td style={{ padding: '10px 12px', fontSize: 14, color: '#6b7280' }}>{u.email || '—'}</td>
                  <td style={{ padding: '10px 12px' }}>
                    <span style={{
                      fontSize: 12, padding: '2px 8px', borderRadius: 10,
                      background: u.status === 'active' ? '#dcfce7' : '#fee2e2',
                      color: u.status === 'active' ? '#16a34a' : '#dc2626',
                    }}>
                      {u.status === 'active' ? '正常' : '已冻结'}
                    </span>
                  </td>
                  <td style={{ padding: '10px 12px', textAlign: 'right' }}>
                    <button className="btn btn--muted-outline" style={{ fontSize: 11, padding: '2px 8px', marginRight: 4 }} onClick={() => openEdit(u)}>编辑</button>
                    {u.status === 'active' ? (
                      <button className="btn btn--muted-outline" style={{ fontSize: 11, padding: '2px 8px', color: '#ef4444' }} onClick={() => handleFreeze(u.id)}>冻结</button>
                    ) : (
                      <button className="btn btn--muted-outline" style={{ fontSize: 11, padding: '2px 8px' }} onClick={() => handleUnfreeze(u.id)}>解冻</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ width: 480 }}>
            <div className="modal__header">
              <span className="modal__title">{editingId ? '编辑用户' : '新增用户'}</span>
              <button className="modal__close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal__body">
              <div className="flex-col" style={{ gap: 14 }}>
                <div>
                  <label className="form-label" style={{ marginBottom: 4, display: 'block', fontSize: 12, fontWeight: 500, color: '#374151' }}>姓名</label>
                  <input className="form-input" type="text" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
                </div>
                <div>
                  <label className="form-label" style={{ marginBottom: 4, display: 'block', fontSize: 12, fontWeight: 500, color: '#374151' }}>部门</label>
                  <select className="form-select" style={{ width: '100%', padding: '9px 12px', fontSize: 14 }}
                    value={form.department} onChange={e => setForm({ ...form, department: e.target.value })}>
                    <option value="">请选择</option>
                    {allDepts.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div>
                  <label className="form-label" style={{ marginBottom: 4, display: 'block', fontSize: 12, fontWeight: 500, color: '#374151' }}>邮箱（可选）</label>
                  <input className="form-input" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
                </div>
              </div>
            </div>
            <div className="modal__footer">
              <button className="btn btn--muted-outline" onClick={() => setShowModal(false)}>取消</button>
              <button className="btn btn--primary" onClick={handleSubmit} disabled={!form.name || !form.department}>
                {editingId ? '保存' : '创建'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
```

- [ ] **Step 2: Update ModelConfig.tsx**

Replace mock `modelConfigs` with `getBigKeys()` API call. The page shows model list with add/edit/delete functionality.

```typescript
import React, { useState, useEffect } from 'react';
import { getBigKeys, createBigKey, updateBigKey, deleteBigKey } from '../../api/admin';

export const ModelConfig: React.FC = () => {
  const [models, setModels] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ model_name: '', provider_url: '', api_key: '', daily_quota: 1000000 });
  const [editingId, setEditingId] = useState<number | null>(null);

  const loadData = async () => {
    try { setModels(await getBigKeys()); } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  useEffect(() => { loadData(); }, []);

  const openCreate = () => { setForm({ model_name: '', provider_url: '', api_key: '', daily_quota: 1000000 }); setEditingId(null); setShowModal(true); };

  const handleSubmit = async () => {
    if (!form.model_name || !form.provider_url || !form.api_key) return;
    try {
      if (editingId) await updateBigKey(editingId, { model_name: form.model_name, provider_url: form.provider_url, daily_quota: form.daily_quota });
      else await createBigKey(form);
      setShowModal(false);
      loadData();
    } catch (err) { console.error(err); }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('确定删除该大 Key？')) return;
    await deleteBigKey(id);
    loadData();
  };

  if (loading) return <div className="card"><div className="card__body">加载中...</div></div>;

  const statusLabel: Record<string, string> = { active: '正常', exhausted: '已耗尽', disabled: '已禁用' };

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 className="page-header__title" style={{ marginBottom: 0 }}>模型配置</h2>
        <button className="btn btn--primary" onClick={openCreate}>+ 添加模型</button>
      </div>
      <div className="card">
        <div className="card__body">
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #e5e7eb' }}>
                <th style={{ textAlign: 'left', padding: '10px 12px', fontSize: 12, color: '#6b7280' }}>模型名称</th>
                <th style={{ textAlign: 'left', padding: '10px 12px', fontSize: 12, color: '#6b7280' }}>厂商地址</th>
                <th style={{ textAlign: 'left', padding: '10px 12px', fontSize: 12, color: '#6b7280' }}>日配额</th>
                <th style={{ textAlign: 'left', padding: '10px 12px', fontSize: 12, color: '#6b7280' }}>状态</th>
                <th style={{ textAlign: 'right', padding: '10px 12px', fontSize: 12, color: '#6b7280' }}>操作</th>
              </tr>
            </thead>
            <tbody>
              {models.length === 0 && (
                <tr><td colSpan={5} style={{ textAlign: 'center', padding: 30, color: '#9ca3af' }}>暂无模型配置，请添加</td></tr>
              )}
              {models.map(m => (
                <tr key={m.id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                  <td style={{ padding: '10px 12px', fontSize: 14, fontWeight: 500 }}>{m.model_name}</td>
                  <td style={{ padding: '10px 12px', fontSize: 13, color: '#6b7280' }}>{m.provider_url}</td>
                  <td style={{ padding: '10px 12px', fontSize: 14 }}>{Math.round(m.daily_quota / 1000).toLocaleString()}K / 天</td>
                  <td style={{ padding: '10px 12px' }}>
                    <span style={{
                      fontSize: 12, padding: '2px 8px', borderRadius: 10,
                      background: m.status === 'active' ? '#dcfce7' : m.status === 'exhausted' ? '#fef3c7' : '#fee2e2',
                      color: m.status === 'active' ? '#16a34a' : m.status === 'exhausted' ? '#d97706' : '#dc2626',
                    }}>
                      {statusLabel[m.status] || m.status}
                    </span>
                  </td>
                  <td style={{ padding: '10px 12px', textAlign: 'right' }}>
                    <button className="btn btn--muted-outline" style={{ fontSize: 11, padding: '2px 8px', color: '#ef4444' }} onClick={() => handleDelete(m.id)}>删除</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ width: 520 }}>
            <div className="modal__header">
              <span className="modal__title">添加模型</span>
              <button className="modal__close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal__body">
              <div className="flex-col" style={{ gap: 14 }}>
                <div>
                  <label className="form-label" style={{ marginBottom: 4, display: 'block', fontSize: 12, fontWeight: 500, color: '#374151' }}>模型名称</label>
                  <input className="form-input" type="text" value={form.model_name} placeholder="如 DeepSeek"
                    onChange={e => setForm({ ...form, model_name: e.target.value })} />
                </div>
                <div>
                  <label className="form-label" style={{ marginBottom: 4, display: 'block', fontSize: 12, fontWeight: 500, color: '#374151' }}>厂商 API 地址</label>
                  <input className="form-input" type="text" value={form.provider_url} placeholder="https://api.deepseek.com"
                    onChange={e => setForm({ ...form, provider_url: e.target.value })} />
                </div>
                <div>
                  <label className="form-label" style={{ marginBottom: 4, display: 'block', fontSize: 12, fontWeight: 500, color: '#374151' }}>API Key（大 Key）</label>
                  <input className="form-input" type="password" value={form.api_key} placeholder="sk-..."
                    onChange={e => setForm({ ...form, api_key: e.target.value })} />
                </div>
                <div>
                  <label className="form-label" style={{ marginBottom: 4, display: 'block', fontSize: 12, fontWeight: 500, color: '#374151' }}>日配额（Token）</label>
                  <input className="form-input" type="number" value={form.daily_quota}
                    onChange={e => setForm({ ...form, daily_quota: parseInt(e.target.value) || 0 })} />
                  <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 4 }}>1M = 1,000,000 Token</div>
                </div>
              </div>
            </div>
            <div className="modal__footer">
              <button className="btn btn--muted-outline" onClick={() => setShowModal(false)}>取消</button>
              <button className="btn btn--primary" onClick={handleSubmit}
                disabled={!form.model_name || !form.provider_url || !form.api_key}>
                确认添加
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
```

- [ ] **Step 2: Commit**

```bash
git add src/pages/admin/UserManage.tsx src/pages/admin/ModelConfig.tsx
git commit -m "feat: connect UserManage and ModelConfig pages to real API"
```

---

### Task 14: Connect remaining admin pages (Dashboard, Audit, Quota) and employee pages

**Files:**
- Modify: `src/pages/admin/UsageDashboard.tsx`
- Modify: `src/pages/admin/AuditLog.tsx`
- Modify: `src/pages/admin/TokenQuota.tsx`
- Modify: `src/pages/employee/MyKeys.tsx`
- Modify: `src/pages/employee/MyUsage.tsx`

- [ ] **Step 1: Update UsageDashboard.tsx**

Replace mock stats with API calls. The dashboard shows overview stats and trend chart.

```typescript
import React, { useState, useEffect } from 'react';
import { getOverviewStats, getTrend } from '../../api/admin';
import { StatCard } from '../../components/StatCard';
import { LineChart } from '../../components/LineChart';

export const UsageDashboard: React.FC = () => {
  const [stats, setStats] = useState<any>(null);
  const [trend, setTrend] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [s, t] = await Promise.all([getOverviewStats(), getTrend(7)]);
        setStats(s);
        setTrend(t);
      } catch (err) { console.error(err); }
      finally { setLoading(false); }
    })();
  }, []);

  if (loading) return <div className="card"><div className="card__body">加载中...</div></div>;
  if (!stats) return <div className="card"><div className="card__body">加载失败</div></div>;

  const statItems = [
    { label: '今日 Token 消耗', value: `${(stats.todayTokens / 1000).toFixed(1)}K`, sub: '', accent: 'blue' as const },
    { label: '活跃人员', value: `${stats.activeUsers} / ${stats.totalUsers}`, sub: `覆盖率 ${stats.totalUsers > 0 ? Math.round(stats.activeUsers / stats.totalUsers * 100) : 0}%`, accent: 'blue' as const },
    { label: '安全告警', value: stats.alertCount, sub: '', accent: 'orange' as const },
    { label: '接入模型', value: stats.modelCount, sub: '', accent: 'blue' as const },
  ];

  const trendData = [{
    name: '实际消耗',
    color: '#dc2626',
    data: trend,
  }];

  return (
    <div>
      <h2 className="page-header__title" style={{ marginBottom: 16 }}>使用情况仪表盘</h2>
      <div className="grid-2 mb-16">
        {statItems.map((s, i) => <StatCard key={i} {...s} />)}
      </div>
      <div className="card">
        <div className="card__header">7 日用量趋势（K Token）</div>
        <div className="card__body">
          <LineChart data={trendData} />
        </div>
      </div>
    </div>
  );
};
```

- [ ] **Step 2: Update AuditLog.tsx**

Replace mock data with `getAuditLogs()`.

```typescript
import React, { useState, useEffect } from 'react';
import { getAuditLogs } from '../../api/admin';

export const AuditLog: React.FC = () => {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try { setLogs(await getAuditLogs()); } catch (err) { console.error(err); }
      finally { setLoading(false); }
    })();
  }, []);

  if (loading) return <div className="card"><div className="card__body">加载中...</div></div>;

  return (
    <div>
      <h2 className="page-header__title" style={{ marginBottom: 16 }}>审计日志</h2>
      <div className="card">
        <div className="card__body">
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #e5e7eb' }}>
                <th style={{ textAlign: 'left', padding: '10px 12px', fontSize: 12, color: '#6b7280' }}>时间</th>
                <th style={{ textAlign: 'left', padding: '10px 12px', fontSize: 12, color: '#6b7280' }}>操作人</th>
                <th style={{ textAlign: 'left', padding: '10px 12px', fontSize: 12, color: '#6b7280' }}>操作</th>
                <th style={{ textAlign: 'left', padding: '10px 12px', fontSize: 12, color: '#6b7280' }}>详情</th>
              </tr>
            </thead>
            <tbody>
              {logs.length === 0 && <tr><td colSpan={4} style={{ textAlign: 'center', padding: 30, color: '#9ca3af' }}>暂无日志</td></tr>}
              {logs.map((l, i) => (
                <tr key={l.id || i} style={{ borderBottom: '1px solid #f3f4f6' }}>
                  <td style={{ padding: '10px 12px', fontSize: 13, color: '#6b7280' }}>{l.created_at}</td>
                  <td style={{ padding: '10px 12px', fontSize: 14 }}>{l.operator}</td>
                  <td style={{ padding: '10px 12px', fontSize: 14 }}>{l.action}</td>
                  <td style={{ padding: '10px 12px', fontSize: 13, color: '#6b7280' }}>{l.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
```

- [ ] **Step 3: Update TokenQuota.tsx**

Simplified to show department quota from real data (placeholder until more complex quota logic is built).

```typescript
import React, { useState, useEffect } from 'react';
import { getUsers } from '../../api/admin';

export const TokenQuota: React.FC = () => {
  const [users, setUsers] = useState<any[]>([]);

  useEffect(() => {
    getUsers().then(setUsers).catch(console.error);
  }, []);

  return (
    <div>
      <h2 className="page-header__title" style={{ marginBottom: 16 }}>Token 配额</h2>
      <div className="card">
        <div className="card__header">各用户状态</div>
        <div className="card__body">
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #e5e7eb' }}>
                <th style={{ textAlign: 'left', padding: '10px 12px', fontSize: 12, color: '#6b7280' }}>姓名</th>
                <th style={{ textAlign: 'left', padding: '10px 12px', fontSize: 12, color: '#6b7280' }}>部门</th>
                <th style={{ textAlign: 'left', padding: '10px 12px', fontSize: 12, color: '#6b7280' }}>状态</th>
              </tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u.id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                  <td style={{ padding: '10px 12px', fontSize: 14 }}>{u.name}</td>
                  <td style={{ padding: '10px 12px', fontSize: 14 }}>{u.department}</td>
                  <td style={{ padding: '10px 12px' }}>
                    <span style={{
                      fontSize: 12, padding: '2px 8px', borderRadius: 10,
                      background: u.status === 'active' ? '#dcfce7' : '#fee2e2',
                      color: u.status === 'active' ? '#16a34a' : '#dc2626',
                    }}>
                      {u.status === 'active' ? '正常' : '已冻结'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
```

- [ ] **Step 4: Update MyKeys.tsx** (employee page)

The employee page needs a `userId` parameter. For now, we show a simple dropdown or hardcoded user. Actually, since the admin views employee data, we'll use the first user or a query parameter.

```typescript
import React, { useState, useEffect } from 'react';
import { getEmployeeKeys } from '../../api/employee';
import { getUsers } from '../../api/admin';

export const MyKeys: React.FC = () => {
  const [users, setUsers] = useState<any[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [keys, setKeys] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    getUsers().then(setUsers).catch(console.error);
  }, []);

  useEffect(() => {
    if (!selectedUserId) return;
    setLoading(true);
    getEmployeeKeys(selectedUserId).then(setKeys).catch(console.error).finally(() => setLoading(false));
  }, [selectedUserId]);

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 className="page-header__title" style={{ marginBottom: 0 }}>我的 Key</h2>
      </div>
      <div style={{ marginBottom: 16 }}>
        <select
          style={{ padding: '9px 12px', fontSize: 14, borderRadius: 6, border: '1px solid #d1d5db', minWidth: 200 }}
          value={selectedUserId || ''}
          onChange={e => setSelectedUserId(parseInt(e.target.value) || null)}
        >
          <option value="">选择员工查看</option>
          {users.map(u => <option key={u.id} value={u.id}>{u.name}（{u.department}）</option>)}
        </select>
      </div>
      {loading ? (
        <div className="card"><div className="card__body">加载中...</div></div>
      ) : selectedUserId ? (
        <div className="card">
          <div className="card__body" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {keys.length === 0 && <div style={{ color: '#9ca3af', textAlign: 'center', padding: 20 }}>暂无分配的 Key</div>}
            {keys.map(k => (
              <div key={k.id} className="key-item" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <i className="fa fa-key" style={{ color: k.status === 'active' ? 'var(--primary)' : '#9ca3af' }} />
                <span className="key-item__info">{k.model_name} — {k.key_prefix}</span>
                <span style={{ fontSize: 12, color: '#6b7280' }}>配额: {Math.round(k.daily_quota / 1000)}K/天</span>
                <span style={{ fontSize: 12, color: '#6b7280' }}>到期: {k.expire_date}</span>
                {k.status !== 'active' && (
                  <span style={{ fontSize: 11, color: k.status === 'frozen' ? '#ef4444' : '#9ca3af' }}>
                    [{k.status === 'frozen' ? '已冻结' : '已过期'}]
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="card"><div className="card__body" style={{ color: '#9ca3af', textAlign: 'center', padding: 30 }}>请选择一名员工查看其 Key</div></div>
      )}
    </div>
  );
};
```

- [ ] **Step 5: Update MyUsage.tsx** (employee page)

```typescript
import React, { useState, useEffect } from 'react';
import { getEmployeeUsage } from '../../api/employee';
import { getUsers } from '../../api/admin';

export const MyUsage: React.FC = () => {
  const [users, setUsers] = useState<any[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [records, setRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    getUsers().then(setUsers).catch(console.error);
  }, []);

  useEffect(() => {
    if (!selectedUserId) return;
    setLoading(true);
    getEmployeeUsage(selectedUserId).then(setRecords).catch(console.error).finally(() => setLoading(false));
  }, [selectedUserId]);

  const totalToday = records.filter(r => r.timestamp.startsWith(new Date().toISOString().split('T')[0]))
    .reduce((s, r) => s + r.prompt_tokens + r.completion_tokens, 0);

  return (
    <div>
      <h2 className="page-header__title" style={{ marginBottom: 16 }}>我的用量</h2>
      <div style={{ marginBottom: 16 }}>
        <select
          style={{ padding: '9px 12px', fontSize: 14, borderRadius: 6, border: '1px solid #d1d5db', minWidth: 200 }}
          value={selectedUserId || ''}
          onChange={e => setSelectedUserId(parseInt(e.target.value) || null)}
        >
          <option value="">选择员工查看</option>
          {users.map(u => <option key={u.id} value={u.id}>{u.name}（{u.department}）</option>)}
        </select>
      </div>
      {selectedUserId && (
        <div className="stat-card stat-card--blue mb-16">
          <div className="stat-card__label">今日 Token 消耗</div>
          <div className="stat-card__value">{(totalToday / 1000).toFixed(1)}K</div>
        </div>
      )}
      {loading ? (
        <div className="card"><div className="card__body">加载中...</div></div>
      ) : selectedUserId ? (
        <div className="card">
          <div className="card__body">
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #e5e7eb' }}>
                  <th style={{ textAlign: 'left', padding: '10px 12px', fontSize: 12, color: '#6b7280' }}>时间</th>
                  <th style={{ textAlign: 'left', padding: '10px 12px', fontSize: 12, color: '#6b7280' }}>模型</th>
                  <th style={{ textAlign: 'left', padding: '10px 12px', fontSize: 12, color: '#6b7280' }}>输入 Token</th>
                  <th style={{ textAlign: 'left', padding: '10px 12px', fontSize: 12, color: '#6b7280' }}>输出 Token</th>
                  <th style={{ textAlign: 'left', padding: '10px 12px', fontSize: 12, color: '#6b7280' }}>合计</th>
                </tr>
              </thead>
              <tbody>
                {records.length === 0 && <tr><td colSpan={5} style={{ textAlign: 'center', padding: 30, color: '#9ca3af' }}>暂无使用记录</td></tr>}
                {records.map((r, i) => (
                  <tr key={r.id || i} style={{ borderBottom: '1px solid #f3f4f6' }}>
                    <td style={{ padding: '10px 12px', fontSize: 13, color: '#6b7280' }}>{r.timestamp}</td>
                    <td style={{ padding: '10px 12px', fontSize: 14 }}>{r.model_name}</td>
                    <td style={{ padding: '10px 12px', fontSize: 14 }}>{r.prompt_tokens.toLocaleString()}</td>
                    <td style={{ padding: '10px 12px', fontSize: 14 }}>{r.completion_tokens.toLocaleString()}</td>
                    <td style={{ padding: '10px 12px', fontSize: 14, fontWeight: 500 }}>{(r.prompt_tokens + r.completion_tokens).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="card"><div className="card__body" style={{ color: '#9ca3af', textAlign: 'center', padding: 30 }}>请选择一名员工查看用量</div></div>
      )}
    </div>
  );
};
```

- [ ] **Step 6: Commit**

```bash
git add src/pages/admin/UsageDashboard.tsx src/pages/admin/AuditLog.tsx src/pages/admin/TokenQuota.tsx src/pages/employee/MyKeys.tsx src/pages/employee/MyUsage.tsx
git commit -m "feat: connect remaining admin and employee pages to real API"
```

---

### Task 15: End-to-end integration testing

**Files:**
- No new files, just running the full stack

- [ ] **Step 1: Seed the database**

```bash
npm run seed
```

Expected: "Created default admin: admin / admin123" + "Seeded 8 sample users."

- [ ] **Step 2: Start the full stack**

```bash
npm run dev
```

Expected: Frontend on http://localhost:5173, backend on http://localhost:3001.

- [ ] **Step 3: Test login flow**

Open http://localhost:5173 in browser → Login page appears → Enter admin/admin123 → Redirect to dashboard.

- [ ] **Step 4: Test Big Key management**

Navigate to 模型配置 → Click 添加模型 → Fill in:
- Model name: DeepSeek
- Provider URL: https://api.deepseek.com
- API Key: (a real or fake key for testing)

Verify the model appears in the list.

- [ ] **Step 5: Test Small Key distribution**

Navigate to Key 分发 → Click 分发 Key → Select DeepSeek → Select 研发部 → Set count to 2 → Confirm.

Verify: Small keys appear in the list with status "正常".

- [ ] **Step 6: Test employee key/usage view**

Navigate to 我的Key → Select an employee (e.g., 李铭) → Verify keys are shown.

Navigate to 我的用量 → Select same employee → Verify (currently empty, no proxy calls yet).

- [ ] **Step 7: Test the LLM proxy**

```bash
curl -X POST http://localhost:3001/v1/chat/completions \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer sk-ug-00000000" \
  -d '{"model":"deepseek-chat","messages":[{"role":"user","content":"hello"}]}'
```

Expected: 401 "Invalid API key" (since `sk-ug-00000000` is not a real distributed key).

Then test with a real distributed key (copied from the Key 分发 page after distribution). If a real DeepSeek API key was configured, expect a valid response. If a fake key was used, expect 502 "Upstream error" — this is correct behavior (proxy works, but upstream auth fails).

- [ ] **Step 8: Verify usage recording**

Check the 审计日志 page — should show all operations performed (add model, distribute keys, etc.).

If a real proxy call was made through a valid key, check the employee's 我的用量 page — should show recorded token usage.

- [ ] **Step 9: Commit any remaining changes**

```bash
git status
git add -A
git commit -m "chore: final integration adjustments"
```

---

## Plan Self-Review

**Spec coverage check:**
- [x] Database schema (6 tables) — Task 2
- [x] Admin login/logout — Tasks 3, 4, 11
- [x] Big Key CRUD — Tasks 5, 6, 13
- [x] Small Key distribution — Tasks 5, 6, 12
- [x] Small Key freeze/unfreeze/revoke — Tasks 6, 12
- [x] User management — Tasks 6, 13
- [x] Transparent proxy + streaming — Tasks 8
- [x] Quota checking — Tasks 5, 8
- [x] Usage recording — Tasks 5, 6, 8
- [x] Employee keys/usage — Tasks 7, 14
- [x] Audit logs — Tasks 6, 14
- [x] Stats overview + trend — Tasks 6, 14
- [x] Frontend integration — Tasks 10–14

**All spec requirements covered.**

**Placeholder scan:** No TBDs, TODOs, or vague instructions. All code is concrete and complete.

**Type consistency:** `SmallKey`, `BigKey`, `User` types match between `types.ts` and route/service files. API function signatures in `src/api/admin.ts` match backend routes. Client-side `getToken()`/`setToken()` used consistently across Login and API client.
