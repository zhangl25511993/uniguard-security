import { Router } from 'express';
import { AuthRequest } from '../middleware/auth';
import { getOverviewStats, getTrend, getAuditLogs, getDashboardData } from '../services/usageService';

export const statsRouter = Router();
export const auditLogRouter = Router();

statsRouter.get('/overview', async (req: AuthRequest, res) => {
  try {
    const stats = await getOverviewStats();
    res.json(stats);
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

statsRouter.get('/trend', async (req: AuthRequest, res) => {
  try {
    const days = parseInt((req.query.days as string) || '7');
    const trend = await getTrend(days);
    res.json(trend);
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

statsRouter.get('/dashboard', async (_req: AuthRequest, res) => {
  try {
    const data = await getDashboardData();
    res.json(data);
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

auditLogRouter.get('/', async (req: AuthRequest, res) => {
  try {
    const logs = await getAuditLogs();
    res.json(logs);
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});
