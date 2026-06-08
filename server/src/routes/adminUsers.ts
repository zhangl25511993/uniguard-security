import { Router } from 'express';
import { getDb, saveDb } from '../db';
import { AuthRequest } from '../middleware/auth';
import { addAuditLog } from '../services/usageService';

export const adminUsersRouter = Router();

adminUsersRouter.get('/', async (req: AuthRequest, res) => {
  try {
    const db = await getDb();
    const results = db.exec('SELECT * FROM users ORDER BY created_at DESC');
    if (!results[0]) { res.json([]); return; }
    const users = results[0].values.map(row => ({
      id: row[0], name: row[1], department: row[2], email: row[3], status: row[4], created_at: row[5]
    }));
    res.json(users);
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

adminUsersRouter.post('/', async (req: AuthRequest, res) => {
  try {
    const { name, department, email } = req.body;
    if (!name || !department) { res.status(400).json({ error: '姓名和部门为必填项' }); return; }
    const db = await getDb();
    db.run('INSERT INTO users (name, department, email) VALUES (?, ?, ?)', [name, department, email || null]);
    // Capture new ID immediately after INSERT, before any other DB writes
    const idResults = db.exec('SELECT last_insert_rowid()');
    const newId = idResults[0]?.values[0]?.[0] as number;
    saveDb();
    await addAuditLog(req.adminUsername!, '新增用户', name, `添加用户 ${name}（${department}）`);
    // Use prepared statement to avoid SQL injection
    const stmt = db.prepare('SELECT * FROM users WHERE id = ?');
    stmt.bind([newId]);
    let user = null;
    if (stmt.step()) {
      const row = stmt.get();
      user = { id: row[0], name: row[1], department: row[2], email: row[3], status: row[4], created_at: row[5] };
    }
    stmt.free();
    res.status(201).json(user);
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

adminUsersRouter.put('/:id', async (req: AuthRequest, res) => {
  try {
    const { name, department, email } = req.body;
    const db = await getDb();
    db.run('UPDATE users SET name = ?, department = ?, email = ? WHERE id = ?',
      [name, department, email || null, parseInt(req.params.id)]);
    saveDb();
    await addAuditLog(req.adminUsername!, '编辑用户', `ID:${req.params.id}`, '修改用户信息');
    res.json({ ok: true });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

adminUsersRouter.post('/:id/freeze', async (req: AuthRequest, res) => {
  try {
    const db = await getDb();
    // Wrap in a transaction so both updates are atomic
    try {
      db.run('BEGIN');
      db.run("UPDATE users SET status = 'frozen' WHERE id = ?", [parseInt(req.params.id)]);
      db.run("UPDATE small_keys SET status = 'frozen' WHERE user_id = ? AND status = 'active'", [parseInt(req.params.id)]);
      db.run('COMMIT');
    } catch (txErr) {
      try { db.run('ROLLBACK'); } catch (_) { /* ignore */ }
      throw txErr;
    }
    saveDb();
    await addAuditLog(req.adminUsername!, '冻结用户', `ID:${req.params.id}`, '冻结用户及其所有小 Key');
    res.json({ ok: true });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

adminUsersRouter.post('/:id/unfreeze', async (req: AuthRequest, res) => {
  try {
    const db = await getDb();
    // Wrap in a transaction and also unfreeze the user's keys (matching freeze behavior)
    try {
      db.run('BEGIN');
      db.run("UPDATE users SET status = 'active' WHERE id = ?", [parseInt(req.params.id)]);
      db.run("UPDATE small_keys SET status = 'active' WHERE user_id = ? AND status = 'frozen'", [parseInt(req.params.id)]);
      db.run('COMMIT');
    } catch (txErr) {
      try { db.run('ROLLBACK'); } catch (_) { /* ignore */ }
      throw txErr;
    }
    saveDb();
    await addAuditLog(req.adminUsername!, '解冻用户', `ID:${req.params.id}`, '解冻用户及其所有小 Key');
    res.json({ ok: true });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});
