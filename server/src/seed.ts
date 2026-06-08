import bcrypt from 'bcryptjs';
import { getDb, saveDb } from './db';
import { seedRiskData } from './services/riskService';

async function seed() {
  const db = await getDb();

  try {
    db.run('BEGIN');

    // Seed default admin account
    const adminRows = db.exec('SELECT id FROM admins WHERE username = \'admin\'');
    if (adminRows.length === 0 || adminRows[0].values.length === 0) {
      const hash = bcrypt.hashSync('admin123', 10);
      db.run('INSERT INTO admins (username, password_hash) VALUES (?, ?)', ['admin', hash]);
      console.log('Created default admin: admin / admin123');
    }

    // Seed sample users
    const userRows = db.exec('SELECT COUNT(*) as count FROM users');
    const userCount = userRows[0]?.values[0]?.[0] as number || 0;

    if (userCount === 0) {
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
      for (const u of sampleUsers) {
        db.run('INSERT INTO users (name, department, email) VALUES (?, ?, ?)', u);
      }
      console.log('Seeded 8 sample users.');
    }

    // Set default password ('123456') for all users without one
    const hash = bcrypt.hashSync('123456', 10);
    db.run('UPDATE users SET password_hash = ? WHERE password_hash IS NULL', [hash]);
    console.log('Set default passwords for users without one.');

    db.run('COMMIT');
  } catch (error) {
    try { db.run('ROLLBACK'); } catch (_) { /* ignore rollback errors */ }
    throw error;
  }

  saveDb();
  console.log('Seed complete.');

  await seedRiskData();
  console.log('Risk data seeded.');
}

seed().catch(console.error);
