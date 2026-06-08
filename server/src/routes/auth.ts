import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { getDb } from '../db';
import { config } from '../config';
import { authMiddleware, AuthRequest } from '../middleware/auth';

export const authRouter = Router();

authRouter.post('/login', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    res.status(400).json({ error: '请输入用户名和密码' });
    return;
  }
  try {
    const db = await getDb();
    const stmt = db.prepare('SELECT * FROM admins WHERE username = ?');
    stmt.bind([username]);
    const rows: any[] = [];
    while (stmt.step()) {
      rows.push(stmt.getAsObject());
    }
    stmt.free();

    if (rows.length === 0 || !bcrypt.compareSync(password, rows[0].password_hash)) {
      res.status(401).json({ error: '用户名或密码错误' });
      return;
    }
    const admin = rows[0];
    const token = jwt.sign({ id: admin.id, username: admin.username, role: 'admin' }, config.jwtSecret, {
      expiresIn: config.jwtExpiresIn,
    });
    res.cookie('token', token, { httpOnly: true, maxAge: 24 * 60 * 60 * 1000, sameSite: 'lax' });
    res.json({ token, username: admin.username, role: 'admin' });
  } catch (err: any) {
    res.status(500).json({ error: '服务器错误: ' + (err.message || '') });
  }
});

authRouter.post('/login-employee', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    res.status(400).json({ error: '请输入用户名和密码' });
    return;
  }
  try {
    const db = await getDb();
    const stmt = db.prepare('SELECT * FROM users WHERE name = ? AND status = ?');
    stmt.bind([username, 'active']);
    const rows: any[] = [];
    while (stmt.step()) rows.push(stmt.getAsObject());
    stmt.free();

    if (rows.length === 0 || !rows[0].password_hash || !bcrypt.compareSync(password, rows[0].password_hash)) {
      res.status(401).json({ error: '用户名或密码错误，或账号已被冻结' });
      return;
    }
    const user = rows[0];
    const token = jwt.sign(
      { user_id: user.id, name: user.name, role: 'employee' },
      config.jwtSecret,
      { expiresIn: config.jwtExpiresIn }
    );
    res.cookie('token', token, { httpOnly: true, maxAge: 24 * 60 * 60 * 1000, sameSite: 'lax' });
    res.json({ token, username: user.name, user_id: user.id, role: 'employee' });
  } catch (err: any) {
    res.status(500).json({ error: '服务器错误: ' + (err.message || '') });
  }
});

authRouter.post('/logout', (_req, res) => {
  res.clearCookie('token');
  res.json({ ok: true });
});

authRouter.get('/me', authMiddleware, (req: AuthRequest, res) => {
  if (req.userRole === 'admin') {
    res.json({ id: req.adminId, username: req.adminUsername, role: 'admin' });
  } else if (req.userRole === 'employee') {
    res.json({ user_id: req.userId, role: 'employee' });
  } else {
    res.status(401).json({ error: '未登录' });
  }
});
